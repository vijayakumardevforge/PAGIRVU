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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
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

        Delivery delivery = deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(req.getId())
                .orElseGet(Delivery::new);
        delivery.setDonationRequest(req);
        delivery.setPickupContact(dto.pickupContact().trim());
        delivery.setPickupScheduledAt(dto.pickupScheduledAt() != null
                ? dto.pickupScheduledAt() : OffsetDateTime.now(ZoneOffset.UTC));
        delivery.setDeliveryStatus(DeliveryStatus.SCHEDULED);
        delivery.setDeliveryNotes(StringUtils.hasText(dto.deliveryNotes()) ? dto.deliveryNotes().trim() : null);

        Donation donation = req.getDonation();
        if (getRemainingQuantity(donation) == 0) {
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
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery record not found: " + deliveryId));
        DonationRequest req = delivery.getDonationRequest();
        enforceParticipantAccess(req, actor);

        DeliveryStatus current = delivery.getDeliveryStatus();
        DeliveryStatus next = dto.deliveryStatus();
        validateTransition(current, next);

        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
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
                if (fullyAllocated) {
                    donation.setDonationStatus(DonationStatus.PICKED_UP);
                }
            }
            case IN_TRANSIT -> {
                if (delivery.getActualPickupAt() == null) {
                    delivery.setActualPickupAt(now);
                }
                if (fullyAllocated) {
                    donation.setDonationStatus(DonationStatus.PICKED_UP);
                }
            }
            case DELIVERED -> {
                delivery.setDeliveryCompletedAt(now);
                req.setRequestStatus(RequestStatus.COMPLETED);
                if (fullyAllocated) {
                    donation.setDonationStatus(DonationStatus.DELIVERED);
                }
            }
            case COMPLETED -> {
                if (delivery.getDeliveryCompletedAt() == null) {
                    delivery.setDeliveryCompletedAt(now);
                }
                req.setRequestStatus(RequestStatus.COMPLETED);
                if (fullyAllocated) {
                    donation.setDonationStatus(DonationStatus.COMPLETED);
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

        requestRepository.save(req);
        donationRepository.save(donation);
        Delivery saved = deliveryRepository.save(delivery);

        User actorEntity = userRepository.getReferenceById(actor.getId());
        auditLogService.logAction(actorEntity, "DELIVERY_STATUS_UPDATED", "DELIVERY",
                saved.getId().toString(), "Transitioned delivery status from " + current + " to " + next);

        return donationMapper.toDeliveryResponse(saved);
    }

    @Transactional
    public DeliveryResponse createHandoverBatch(HandoverBatchRequest dto, UUID providerUserId) {
        DonationRequest req = requestRepository.findById(dto.donationRequestId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + dto.donationRequestId()));
        if (!req.getDonation().getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to create handovers for another provider.");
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
        delivery.setActualPickupAt(OffsetDateTime.now(ZoneOffset.UTC));
        delivery.setDeliveryStatus(DeliveryStatus.PICKED_UP);
        delivery.setConditionNote(StringUtils.hasText(dto.conditionNote()) ? dto.conditionNote().trim() : null);

        Delivery saved = deliveryRepository.save(delivery);
        if (getRemainingQuantity(req.getDonation()) == 0) {
            req.getDonation().setDonationStatus(DonationStatus.PICKED_UP);
            donationRepository.save(req.getDonation());
        }

        auditLogService.logAction(req.getDonation().getProvider().getUser(), "HANDOVER_DISPATCHED", "DELIVERY",
                saved.getId().toString(),
                "Dispatched handover batch (" + dto.quantitySent() + ") for request " + req.getId());
        return donationMapper.toDeliveryResponse(saved);
    }

    @Transactional
    public DeliveryResponse confirmReceipt(UUID deliveryId, ConfirmReceiptRequest dto, UUID ngoUserId) {
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResourceNotFoundException("Handover/delivery record not found: " + deliveryId));
        DonationRequest req = delivery.getDonationRequest();
        if (!req.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to confirm receipt for another NGO.");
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
        delivery.setDeliveryCompletedAt(OffsetDateTime.now(ZoneOffset.UTC));
        delivery.setDeliveryStatus(DeliveryStatus.DELIVERED);

        Delivery saved = deliveryRepository.save(delivery);
        if (getRemainingQuantity(req.getDonation()) == 0) {
            req.getDonation().setDonationStatus(DonationStatus.DELIVERED);
            donationRepository.save(req.getDonation());
        }

        auditLogService.logAction(req.getNgo().getUser(), "RECEIPT_CONFIRMED", "DELIVERY",
                saved.getId().toString(),
                "NGO confirmed receipt of quantity " + dto.quantityReceived()
                        + (discrepancy ? " (discrepancy flagged)" : ""));
        return donationMapper.toDeliveryResponse(saved);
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
