package com.pagirvu.service;

import com.pagirvu.dto.request.ConfirmReceiptRequest;
import com.pagirvu.dto.request.CreateDeliveryRequest;
import com.pagirvu.dto.request.HandoverBatchRequest;
import com.pagirvu.dto.request.UpdateDeliveryStatusRequest;
import com.pagirvu.dto.response.DeliveryResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.DeliveryRepository;
import com.pagirvu.repository.DonationRepository;
import com.pagirvu.repository.DonationRequestRepository;
import com.pagirvu.repository.UserRepository;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.util.IstClock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class DeliveryService {

    private final DeliveryRepository deliveryRepository;
    private final DonationRequestRepository requestRepository;
    private final DonationRepository donationRepository;
    private final UserRepository userRepository;
    private final ProviderService providerService;
    private final NgoService ngoService;
    private final AuditLogService auditLogService;
    private final DonationMapper donationMapper;

    public DeliveryService(
            DeliveryRepository deliveryRepository,
            DonationRequestRepository requestRepository,
            DonationRepository donationRepository,
            UserRepository userRepository,
            ProviderService providerService,
            NgoService ngoService,
            AuditLogService auditLogService,
            DonationMapper donationMapper
    ) {
        this.deliveryRepository = deliveryRepository;
        this.requestRepository = requestRepository;
        this.donationRepository = donationRepository;
        this.userRepository = userRepository;
        this.providerService = providerService;
        this.ngoService = ngoService;
        this.auditLogService = auditLogService;
        this.donationMapper = donationMapper;
    }

    @Transactional
    public DeliveryResponse scheduleDelivery(CreateDeliveryRequest dto, AuthenticatedUser actor) {
        DonationRequest req = requestRepository.findById(dto.donationRequestId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + dto.donationRequestId()));

        if (req.getRequestStatus() != RequestStatus.ACCEPTED) {
            throw new BadRequestException("Delivery can only be scheduled for ACCEPTED donation requests.");
        }

        enforceParticipantAccess(req, actor);
        Donation donation = req.getDonation();
        if (donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED) {
            throw new BadRequestException("Delivery cannot be scheduled for a "
                    + donation.getDonationStatus().name().toLowerCase() + " donation.");
        }

        Delivery delivery = deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(req.getId())
                .orElseGet(Delivery::new);
        if (delivery.getId() != null && (delivery.getDeliveryStatus() == DeliveryStatus.PICKED_UP
                || delivery.getDeliveryStatus() == DeliveryStatus.IN_TRANSIT
                || delivery.getDeliveryStatus() == DeliveryStatus.DELIVERED
                || delivery.getDeliveryStatus() == DeliveryStatus.COMPLETED)) {
            throw new BadRequestException("Delivery is already " + delivery.getDeliveryStatus().name()
                    + " and cannot be reset to SCHEDULED.");
        }
        delivery.setDonationRequest(req);
        delivery.setPickupContact(dto.pickupContact().trim());
        delivery.setPickupScheduledAt(dto.pickupScheduledAt() != null
                ? dto.pickupScheduledAt() : IstClock.now());
        delivery.setDeliveryStatus(DeliveryStatus.SCHEDULED);
        delivery.setDeliveryNotes(StringUtils.hasText(dto.deliveryNotes()) ? dto.deliveryNotes().trim() : null);

        if (getRemainingQuantity(donation) == 0
                && donation.getDonationStatus() != DonationStatus.PICKED_UP
                && donation.getDonationStatus() != DonationStatus.DELIVERED
                && donation.getDonationStatus() != DonationStatus.COMPLETED) {
            donation.setDonationStatus(DonationStatus.PICKUP_SCHEDULED);
            donationRepository.save(donation);
        }

        Delivery saved = deliveryRepository.save(delivery);
        User actorEntity = userRepository.getReferenceById(actor.getId());
        auditLogService.logAction(actorEntity, "DELIVERY_SCHEDULED", "DELIVERY",
                saved.getId().toString(), "Scheduled pickup for donation " + donation.getId());

        return donationMapper.toDeliveryResponse(saved);
    }

    @Transactional
    public DeliveryResponse updateDeliveryStatus(
            UUID deliveryId,
            UpdateDeliveryStatusRequest dto,
            AuthenticatedUser actor
    ) {
        Delivery delivery = deliveryRepository.findByIdForUpdate(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery record not found: " + deliveryId));
        DonationRequest req = delivery.getDonationRequest();
        enforceParticipantAccess(req, actor);

        DeliveryStatus current = delivery.getDeliveryStatus();
        DeliveryStatus next = dto.deliveryStatus();
        validateTransition(current, next);

        OffsetDateTime now = IstClock.now();
        delivery.setDeliveryStatus(next);

        if (StringUtils.hasText(dto.pickupContact())) {
            delivery.setPickupContact(dto.pickupContact().trim());
        }
        if (dto.pickupScheduledAt() != null) {
            delivery.setPickupScheduledAt(dto.pickupScheduledAt());
        }
        if (StringUtils.hasText(dto.deliveryNotes())) {
            delivery.setDeliveryNotes(dto.deliveryNotes().trim());
        }

        Donation donation = req.getDonation();
        boolean fullyAllocated = getRemainingQuantity(donation) == 0;
        switch (next) {
            case PICKED_UP -> {
                delivery.setActualPickupAt(now);
                if (fullyAllocated
                        && donation.getDonationStatus() != DonationStatus.DELIVERED
                        && donation.getDonationStatus() != DonationStatus.COMPLETED) {
                    donation.setDonationStatus(DonationStatus.PICKED_UP);
                }
            }
            case IN_TRANSIT -> {
                if (delivery.getActualPickupAt() == null) {
                    delivery.setActualPickupAt(now);
                }
                if (fullyAllocated
                        && donation.getDonationStatus() != DonationStatus.DELIVERED
                        && donation.getDonationStatus() != DonationStatus.COMPLETED) {
                    donation.setDonationStatus(DonationStatus.PICKED_UP);
                }
            }
            case DELIVERED -> delivery.setDeliveryCompletedAt(now);
            case COMPLETED -> {
                if (delivery.getDeliveryCompletedAt() == null) {
                    delivery.setDeliveryCompletedAt(now);
                }
            }
            case CANCELLED -> {
                if (current == DeliveryStatus.PICKED_UP || current == DeliveryStatus.IN_TRANSIT) {
                    throw new BadRequestException("Cannot cancel delivery once already picked up.");
                }
            }
            case SCHEDULED -> {
                if (fullyAllocated) {
                    donation.setDonationStatus(DonationStatus.PICKUP_SCHEDULED);
                }
            }
        }

        Delivery saved = deliveryRepository.save(delivery);
        syncRequestAndDonationCompletionStatus(req, donation);

        User actorEntity = userRepository.getReferenceById(actor.getId());
        auditLogService.logAction(actorEntity, "DELIVERY_STATUS_UPDATED", "DELIVERY",
                saved.getId().toString(), "Transitioned delivery status from " + current + " to " + next);

        return donationMapper.toDeliveryResponse(saved);
    }

    @Transactional
    public DeliveryResponse createHandoverBatch(HandoverBatchRequest dto, UUID providerUserId) {
        DonationRequest req = requestRepository.findByIdForUpdate(dto.donationRequestId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + dto.donationRequestId()));
        Donation donation = req.getDonation();
        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to create handovers for another provider.");
        }
        if (donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED
                || donation.getDonationStatus() == DonationStatus.COMPLETED) {
            throw new BadRequestException("Handover dispatch is disabled for a "
                    + donation.getDonationStatus().name().toLowerCase() + " donation.");
        }
        if (donation.getDonationType() == DonationType.FOOD
                && donation.getFoodDetails() != null
                && !donation.getFoodDetails().getBestBeforeDatetime().isAfter(IstClock.now())) {
            throw new BadRequestException("Cannot dispatch handover: food listing has passed its best-before deadline.");
        }
        if (req.getRequestStatus() != RequestStatus.ACCEPTED) {
            throw new BadRequestException("Handover batches can only be dispatched for ACCEPTED requests.");
        }

        List<Delivery> existingBatches = deliveryRepository.findByDonationRequestIdOrderByUpdatedAtDesc(req.getId());
        int alreadyDispatched = existingBatches.stream()
                .filter(d -> d.getQuantitySent() != null && d.getDeliveryStatus() != DeliveryStatus.CANCELLED)
                .mapToInt(Delivery::getQuantitySent)
                .sum();
        if (alreadyDispatched + dto.quantitySent() > req.getRequestedQuantity()) {
            throw new BadRequestException("Total dispatched (" + (alreadyDispatched + dto.quantitySent())
                    + ") cannot exceed agreed allocation (" + req.getRequestedQuantity() + ").");
        }

        // Reuse the initial auto-created SCHEDULED placeholder if it had no quantitySent yet
        Delivery delivery = existingBatches.stream()
                .filter(d -> d.getDeliveryStatus() == DeliveryStatus.SCHEDULED && d.getQuantitySent() == null)
                .findFirst()
                .orElseGet(Delivery::new);

        delivery.setDonationRequest(req);
        delivery.setBatchLabel(StringUtils.hasText(dto.batchLabel())
                ? dto.batchLabel().trim()
                : "Batch " + (existingBatches.stream().filter(d -> d.getQuantitySent() != null).count() + 1));
        delivery.setQuantitySent(dto.quantitySent());
        delivery.setPickupContact(dto.pickupContact().trim());
        delivery.setActualPickupAt(IstClock.now());
        delivery.setDeliveryStatus(DeliveryStatus.PICKED_UP);
        delivery.setConditionNote(StringUtils.hasText(dto.conditionNote()) ? dto.conditionNote().trim() : null);

        Delivery saved = deliveryRepository.save(delivery);
        if (getRemainingQuantity(donation) == 0
                && donation.getDonationStatus() != DonationStatus.DELIVERED
                && donation.getDonationStatus() != DonationStatus.COMPLETED) {
            donation.setDonationStatus(DonationStatus.PICKED_UP);
            donationRepository.save(donation);
        }

        auditLogService.logAction(donation.getProvider().getUser(), "HANDOVER_DISPATCHED", "DELIVERY",
                saved.getId().toString(),
                "Dispatched handover batch (" + dto.quantitySent() + ") for request " + req.getId());
        return donationMapper.toDeliveryResponse(saved);
    }

    @Transactional
    public DeliveryResponse confirmReceipt(UUID deliveryId, ConfirmReceiptRequest dto, UUID ngoUserId) {
        Delivery delivery = deliveryRepository.findByIdForUpdate(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Handover/delivery record not found: " + deliveryId));
        DonationRequest req = delivery.getDonationRequest();
        if (!req.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to confirm receipt for another NGO.");
        }
        if (delivery.getDeliveryStatus() != DeliveryStatus.PICKED_UP
                && delivery.getDeliveryStatus() != DeliveryStatus.IN_TRANSIT) {
            throw new BadRequestException("Receipt confirmation is only allowed for dispatched batches in PICKED_UP or IN_TRANSIT status (current status: "
                    + delivery.getDeliveryStatus().name() + ").");
        }

        int sent = delivery.getQuantitySent() != null ? delivery.getQuantitySent() : req.getRequestedQuantity();
        if (dto.quantityReceived() > sent) {
            throw new BadRequestException("Received quantity cannot exceed quantity sent (" + sent + ").");
        }

        boolean discrepancy = Boolean.TRUE.equals(dto.discrepancyFlagged()) || dto.quantityReceived() < sent;
        delivery.setQuantityReceived(dto.quantityReceived());
        delivery.setConditionNote(StringUtils.hasText(dto.conditionNote()) ? dto.conditionNote().trim() : delivery.getConditionNote());
        delivery.setDiscrepancyFlagged(discrepancy);
        if (StringUtils.hasText(dto.discrepancyResolutionNote())) {
            delivery.setDiscrepancyResolutionNote(dto.discrepancyResolutionNote().trim());
            if (!discrepancy) {
                delivery.setDiscrepancyFlagged(false);
            }
        }
        delivery.setDeliveryCompletedAt(IstClock.now());
        delivery.setDeliveryStatus(DeliveryStatus.DELIVERED);

        Delivery saved = deliveryRepository.save(delivery);
        syncRequestAndDonationCompletionStatus(req, req.getDonation());

        auditLogService.logAction(req.getNgo().getUser(), "RECEIPT_CONFIRMED", "DELIVERY",
                saved.getId().toString(),
                "NGO confirmed receipt of quantity " + dto.quantityReceived()
                        + (discrepancy ? " (discrepancy flagged)" : ""));
        return donationMapper.toDeliveryResponse(saved);
    }

    private void syncRequestAndDonationCompletionStatus(DonationRequest req, Donation donation) {
        List<Delivery> reqDeliveries = deliveryRepository.findByDonationRequestIdOrderByUpdatedAtDesc(req.getId());
        List<Delivery> activeReqDeliveries = reqDeliveries.stream()
                .filter(d -> d.getDeliveryStatus() != DeliveryStatus.CANCELLED)
                .toList();
        boolean anyReqInFlight = activeReqDeliveries.stream().anyMatch(d ->
                d.getDeliveryStatus() == DeliveryStatus.SCHEDULED
                        || d.getDeliveryStatus() == DeliveryStatus.PICKED_UP
                        || d.getDeliveryStatus() == DeliveryStatus.IN_TRANSIT);
        boolean hasBatches = activeReqDeliveries.stream().anyMatch(d -> d.getQuantitySent() != null);
        int sentTotal = activeReqDeliveries.stream()
                .filter(d -> d.getQuantitySent() != null)
                .mapToInt(Delivery::getQuantitySent)
                .sum();
        boolean reqComplete = !activeReqDeliveries.isEmpty()
                && !anyReqInFlight
                && (!hasBatches || sentTotal >= req.getRequestedQuantity());

        if (reqComplete && req.getRequestStatus() == RequestStatus.ACCEPTED) {
            req.setRequestStatus(RequestStatus.COMPLETED);
        }
        requestRepository.save(req);

        if (getRemainingQuantity(donation) == 0) {
            List<DonationRequest> allReqs = requestRepository.findByDonationId(donation.getId());
            boolean hasOpenOrPendingReqs = allReqs.stream().anyMatch(r ->
                    r.getRequestStatus() == RequestStatus.PENDING
                            || r.getRequestStatus() == RequestStatus.REVISION_PROPOSED
                            || r.getRequestStatus() == RequestStatus.ACCEPTED);
            boolean hasCompletedReq = allReqs.stream()
                    .anyMatch(r -> r.getRequestStatus() == RequestStatus.COMPLETED);
            if (!hasOpenOrPendingReqs && hasCompletedReq) {
                List<Delivery> allDonationDeliveries = deliveryRepository.findByDonationRequest_Donation_Id(donation.getId())
                        .stream()
                        .filter(d -> d.getDeliveryStatus() != DeliveryStatus.CANCELLED)
                        .toList();
                boolean allCompleted = !allDonationDeliveries.isEmpty()
                        && allDonationDeliveries.stream().allMatch(d -> d.getDeliveryStatus() == DeliveryStatus.COMPLETED);
                boolean allDeliveredOrCompleted = !allDonationDeliveries.isEmpty()
                        && allDonationDeliveries.stream().allMatch(d ->
                                d.getDeliveryStatus() == DeliveryStatus.DELIVERED
                                        || d.getDeliveryStatus() == DeliveryStatus.COMPLETED);
                if (allCompleted) {
                    donation.setDonationStatus(DonationStatus.COMPLETED);
                } else if (allDeliveredOrCompleted) {
                    donation.setDonationStatus(DonationStatus.DELIVERED);
                }
            }
        }
        donationRepository.save(donation);
    }

    @Transactional(readOnly = true)
    public DeliveryResponse getDeliveryById(UUID deliveryId, AuthenticatedUser viewer) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery record not found: " + deliveryId));
        if (viewer.getRole() != UserRole.MANAGER_OWNER) {
            enforceParticipantAccess(delivery.getDonationRequest(), viewer);
        }
        return donationMapper.toDeliveryResponse(delivery);
    }

    @Transactional(readOnly = true)
    public PagedResponse<DeliveryResponse> getMyDeliveries(AuthenticatedUser viewer, Pageable pageable) {
        Page<Delivery> page;
        if (viewer.getRole() == UserRole.ADMIN || viewer.getRole() == UserRole.MANAGER_OWNER) {
            page = deliveryRepository.findAll(pageable);
        } else if (viewer.getRole() == UserRole.PROVIDER) {
            ProviderProfile provider = providerService.getProviderEntityByUserId(viewer.getId());
            page = deliveryRepository.findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(
                    provider.getId(), pageable);
        } else if (viewer.getRole() == UserRole.NGO) {
            NgoProfile ngo = ngoService.getNgoEntityByUserId(viewer.getId());
            page = deliveryRepository.findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(ngo.getId(), pageable);
        } else {
            throw new ForbiddenActionException("Unsupported role for deliveries listing.");
        }
        return PagedResponse.fromPage(page, donationMapper::toDeliveryResponse);
    }

    private void enforceParticipantAccess(DonationRequest req, AuthenticatedUser actor) {
        if (actor.getRole() == UserRole.ADMIN) {
            return;
        }
        boolean isProvider = req.getDonation().getProvider().getUser().getId().equals(actor.getId());
        boolean isNgo = req.getNgo().getUser().getId().equals(actor.getId());
        if (!isProvider && !isNgo) {
            throw new ForbiddenActionException("You are not authorised to access or update this delivery record.");
        }
    }

    private void validateTransition(DeliveryStatus current, DeliveryStatus next) {
        if (current == next) {
            return;
        }
        boolean valid = switch (current) {
            case SCHEDULED -> next == DeliveryStatus.PICKED_UP || next == DeliveryStatus.DELIVERED || next == DeliveryStatus.CANCELLED;
            case PICKED_UP -> next == DeliveryStatus.IN_TRANSIT || next == DeliveryStatus.DELIVERED || next == DeliveryStatus.COMPLETED;
            case IN_TRANSIT -> next == DeliveryStatus.DELIVERED || next == DeliveryStatus.COMPLETED;
            case DELIVERED -> next == DeliveryStatus.COMPLETED;
            case COMPLETED, CANCELLED -> false;
        };
        if (!valid) {
            throw new BadRequestException("Invalid delivery status transition from "
                    + current.name() + " to " + next.name());
        }
    }

    private int getRemainingQuantity(Donation donation) {
        if (donation.getDonationType() == DonationType.FOOD && donation.getFoodDetails() != null) {
            return donation.getFoodDetails().getRemainingServings();
        }
        if (donation.getDonationType() == DonationType.GOODS && donation.getGoodsDetails() != null) {
            return donation.getGoodsDetails().getRemainingQuantity();
        }
        return 0;
    }
}
