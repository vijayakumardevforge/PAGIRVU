package com.pagirvu.service;

import com.pagirvu.dto.request.CreateDonationRequestDto;
import com.pagirvu.dto.request.ProposeRevisionRequest;
import com.pagirvu.dto.request.RespondDonationRequestDto;
import com.pagirvu.dto.response.DonationRequestResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ConflictException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.*;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.util.IstClock;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DonationRequestService {

    private final DonationRepository donationRepository;
    private final FoodDonationDetailsRepository foodDetailsRepository;
    private final GoodsDonationDetailsRepository goodsDetailsRepository;
    private final DonationRequestRepository requestRepository;
    private final DeliveryRepository deliveryRepository;
    private final ResourceRequirementRepository requirementRepository;
    private final NgoService ngoService;
    private final AuditLogService auditLogService;
    private final DonationMapper donationMapper;

    public DonationRequestService(
            DonationRepository donationRepository,
            FoodDonationDetailsRepository foodDetailsRepository,
            GoodsDonationDetailsRepository goodsDetailsRepository,
            DonationRequestRepository requestRepository,
            DeliveryRepository deliveryRepository,
            NgoService ngoService,
            AuditLogService auditLogService,
            DonationMapper donationMapper
    ) {
        this(donationRepository, foodDetailsRepository, goodsDetailsRepository, requestRepository,
                deliveryRepository, null, ngoService, auditLogService, donationMapper);
    }

    @Autowired
    public DonationRequestService(
            DonationRepository donationRepository,
            FoodDonationDetailsRepository foodDetailsRepository,
            GoodsDonationDetailsRepository goodsDetailsRepository,
            DonationRequestRepository requestRepository,
            DeliveryRepository deliveryRepository,
            ResourceRequirementRepository requirementRepository,
            NgoService ngoService,
            AuditLogService auditLogService,
            DonationMapper donationMapper
    ) {
        this.donationRepository = donationRepository;
        this.foodDetailsRepository = foodDetailsRepository;
        this.goodsDetailsRepository = goodsDetailsRepository;
        this.requestRepository = requestRepository;
        this.deliveryRepository = deliveryRepository;
        this.requirementRepository = requirementRepository;
        this.ngoService = ngoService;
        this.auditLogService = auditLogService;
        this.donationMapper = donationMapper;
    }

    @Transactional
    public DonationRequestResponse createRequest(UUID donationId, UUID ngoUserId, CreateDonationRequestDto dto) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(ngoUserId);
        if (ngo.getVerificationStatus() != VerificationStatus.VERIFIED
                || ngo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Trust / NGO account must be verified by an Admin and active before requesting donations.");
        }
        DonationType donationType = donationRepository.findDonationTypeById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        FoodDonationDetails foodDetails = null;
        GoodsDonationDetails goodsDetails = null;
        if (donationType == DonationType.FOOD) {
            foodDetails = foodDetailsRepository.findByDonationIdForUpdate(donationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Food details not found for donation."));
        } else {
            goodsDetails = goodsDetailsRepository.findByDonationIdForUpdate(donationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Goods details not found for donation."));
        }
        Donation donation = donationRepository.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        if (donation.getTargetNgo() != null && !donation.getTargetNgo().getId().equals(ngo.getId())) {
            throw new ForbiddenActionException("This donation was directed to a different NGO.");
        }
        if (donation.getDonationStatus() != DonationStatus.AVAILABLE
                && donation.getDonationStatus() != DonationStatus.REQUESTED) {
            throw new BadRequestException("Donation is not open for requests (current status: "
                    + donation.getDonationStatus().name() + ").");
        }

        boolean duplicate = requestRepository.existsByDonationIdAndNgoIdAndRequestStatusIn(
                donationId, ngo.getId(),
                List.of(RequestStatus.PENDING, RequestStatus.REVISION_PROPOSED, RequestStatus.ACCEPTED)
        );
        if (duplicate) {
            throw new ConflictException("Your NGO already has an active request for this donation.");
        }

        if (donationType == DonationType.FOOD) {
            if (!donationMapper.isNgoEligibleForFoodDonation(donation, ngo)) {
                throw new BadRequestException(
                        "This food donation is limited to the donor's district or exceeds the donor's transport distance range.");
            }
            FoodDonationService.validateFoodUnitNotKgOrLiters(dto.quantityUnit());
            if (!foodDetails.getBestBeforeDatetime().isAfter(IstClock.now())) {
                throw new BadRequestException("Cannot request expired food: best-before deadline has passed.");
            }
            if (dto.requestedQuantity() > foodDetails.getRemainingServings()) {
                throw new BadRequestException("Requested servings (" + dto.requestedQuantity()
                        + ") exceed available remaining servings (" + foodDetails.getRemainingServings() + ").");
            }
        } else {
            if (dto.requestedQuantity() > goodsDetails.getRemainingQuantity()) {
                throw new BadRequestException("Requested quantity (" + dto.requestedQuantity()
                        + ") exceed remaining available goods (" + goodsDetails.getRemainingQuantity() + ").");
            }
        }

        DonationRequest req = new DonationRequest();
        req.setDonation(donation);
        req.setNgo(ngo);
        req.setInitiatedBy("NGO");
        req.setRequestedQuantity(dto.requestedQuantity());
        req.setRequestMessage(StringUtils.hasText(dto.requestMessage()) ? dto.requestMessage().trim() : null);
        req.setRequestStatus(RequestStatus.PENDING);
        if (dto.requirementId() != null && requirementRepository != null) {
            ResourceRequirement linkedReq = requirementRepository.findById(dto.requirementId())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked requirement not found."));
            req.setRequirement(linkedReq);
        }

        if (donation.getDonationStatus() == DonationStatus.AVAILABLE) {
            donation.setDonationStatus(DonationStatus.REQUESTED);
            donationRepository.save(donation);
        }

        DonationRequest saved = requestRepository.save(req);
        auditLogService.logAction(ngo.getUser(), "DONATION_REQUEST_CREATED", "DONATION_REQUEST",
                saved.getId().toString(),
                "NGO requested quantity " + dto.requestedQuantity() + " for donation " + donationId);

        return donationMapper.toRequestResponse(saved, null);
    }

    @Transactional
    public DonationRequestResponse acceptRequest(UUID requestId, UUID providerUserId, RespondDonationRequestDto dto) {
        UUID donationId = requestRepository.findDonationIdByRequestId(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        DonationType donationType = donationRepository.findDonationTypeById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        FoodDonationDetails foodLock = donationType == DonationType.FOOD
                ? foodDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Food details not found."))
                : null;
        GoodsDonationDetails goodsLock = donationType == DonationType.GOODS
                ? goodsDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."))
                : null;
        Donation donation = donationRepository.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));

        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to accept requests for another provider's donation.");
        }
        if (donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED
                || donation.getDonationStatus() == DonationStatus.COMPLETED) {
            throw new BadRequestException("Cannot accept request: donation is " + donation.getDonationStatus().name() + ".");
        }
        if (req.getRequestStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Only PENDING requests can be accepted (current status: "
                    + req.getRequestStatus().name() + ").");
        }

        if (donationType == DonationType.FOOD) {
            if (!foodLock.getBestBeforeDatetime().isAfter(IstClock.now())) {
                throw new BadRequestException("Cannot accept request: food donation has passed its best-before deadline.");
            }
            if (req.getRequestedQuantity() > foodLock.getRemainingServings()) {
                throw new ConflictException("Cannot accept request: requested servings (" + req.getRequestedQuantity()
                        + ") exceed remaining servings (" + foodLock.getRemainingServings() + ").");
            }
            int remaining = foodLock.getRemainingServings() - req.getRequestedQuantity();
            foodLock.setRemainingServings(remaining);
            foodDetailsRepository.save(foodLock);
            donation.setDonationStatus(remaining == 0 ? DonationStatus.ACCEPTED : DonationStatus.AVAILABLE);
        } else {
            if (req.getRequestedQuantity() > goodsLock.getRemainingQuantity()) {
                throw new ConflictException("Cannot accept request: requested quantity (" + req.getRequestedQuantity()
                        + ") exceed remaining quantity (" + goodsLock.getRemainingQuantity() + ").");
            }
            int remaining = goodsLock.getRemainingQuantity() - req.getRequestedQuantity();
            goodsLock.setRemainingQuantity(remaining);
            goodsDetailsRepository.save(goodsLock);
            donation.setDonationStatus(remaining == 0 ? DonationStatus.ACCEPTED : DonationStatus.AVAILABLE);
        }

        req.setRequestStatus(RequestStatus.ACCEPTED);
        req.setRespondedAt(IstClock.now());
        if (dto != null && StringUtils.hasText(dto.responseMessage())) {
            req.setResponseMessage(dto.responseMessage().trim());
        }

        donationRepository.save(donation);
        DonationRequest savedReq = requestRepository.save(req);

        String pickupContact = (dto != null && StringUtils.hasText(dto.pickupContact()))
                ? dto.pickupContact().trim()
                : (StringUtils.hasText(donation.getProvider().getContactPhone())
                ? donation.getProvider().getContactPhone()
                : donation.getProvider().getUser().getPhoneNumber());

        Delivery delivery = deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(savedReq.getId()).orElseGet(Delivery::new);
        delivery.setDonationRequest(savedReq);
        delivery.setPickupContact(pickupContact);
        delivery.setDeliveryStatus(DeliveryStatus.SCHEDULED);
        Delivery savedDelivery = deliveryRepository.save(delivery);

        auditLogService.logAction(donation.getProvider().getUser(), "DONATION_REQUEST_ACCEPTED", "DONATION_REQUEST",
                savedReq.getId().toString(),
                "Accepted request quantity " + savedReq.getRequestedQuantity() + " from NGO " + req.getNgo().getTrustName());

        return donationMapper.toRequestResponse(savedReq, savedDelivery);
    }

    @Transactional
    public DonationRequestResponse rejectRequest(UUID requestId, UUID providerUserId, RespondDonationRequestDto dto) {
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        Donation donation = req.getDonation();

        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to reject requests for another provider's donation.");
        }
        if (req.getRequestStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Only PENDING requests can be rejected.");
        }

        req.setRequestStatus(RequestStatus.REJECTED);
        req.setRespondedAt(IstClock.now());
        req.setResponseMessage(dto != null && StringUtils.hasText(dto.responseMessage())
                ? dto.responseMessage().trim() : "Request declined by provider.");
        DonationRequest saved = requestRepository.save(req);

        restoreAvailableIfNoActiveRequests(donation);
        auditLogService.logAction(donation.getProvider().getUser(), "DONATION_REQUEST_REJECTED", "DONATION_REQUEST",
                saved.getId().toString(), "Provider rejected NGO donation request.");

        return donationMapper.toRequestResponse(saved, null);
    }

    @Transactional
    public DonationRequestResponse proposeRevision(UUID requestId, UUID providerUserId, ProposeRevisionRequest dto) {
        UUID donationId = requestRepository.findDonationIdByRequestId(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        DonationType donationType = donationRepository.findDonationTypeById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        FoodDonationDetails foodLock = donationType == DonationType.FOOD
                ? foodDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Food details not found."))
                : null;
        GoodsDonationDetails goodsLock = donationType == DonationType.GOODS
                ? goodsDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."))
                : null;
        Donation donation = donationRepository.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));

        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to propose revisions for another provider's donation.");
        }
        if (donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED
                || donation.getDonationStatus() == DonationStatus.COMPLETED) {
            throw new BadRequestException("Cannot propose revision: donation is " + donation.getDonationStatus().name() + ".");
        }
        if (req.getRequestStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("Quantity revision can only be proposed for PENDING requests.");
        }
        if (donationType == DonationType.FOOD && !foodLock.getBestBeforeDatetime().isAfter(IstClock.now())) {
            throw new BadRequestException("Cannot propose revision: food donation has passed its best-before deadline.");
        }
        int remaining = donationType == DonationType.FOOD
                ? foodLock.getRemainingServings()
                : goodsLock.getRemainingQuantity();
        if (dto.revisedQuantity() > remaining) {
            throw new ConflictException("Revised quantity exceeds remaining available quantity (" + remaining + ").");
        }
        req.setRevisedQuantity(dto.revisedQuantity());
        req.setRequestStatus(RequestStatus.REVISION_PROPOSED);
        req.setRespondedAt(IstClock.now());
        if (StringUtils.hasText(dto.responseMessage())) {
            req.setResponseMessage(dto.responseMessage().trim());
        }
        DonationRequest saved = requestRepository.save(req);
        auditLogService.logAction(donation.getProvider().getUser(), "DONATION_REVISION_PROPOSED", "DONATION_REQUEST",
                saved.getId().toString(), "Proposed revised quantity " + dto.revisedQuantity());
        return donationMapper.toRequestResponse(saved, null);
    }

    @Transactional
    public DonationRequestResponse ngoAcceptProposal(UUID requestId, UUID ngoUserId, RespondDonationRequestDto dto) {
        UUID donationId = requestRepository.findDonationIdByRequestId(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        DonationType donationType = donationRepository.findDonationTypeById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        FoodDonationDetails foodLock = donationType == DonationType.FOOD
                ? foodDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Food details not found."))
                : null;
        GoodsDonationDetails goodsLock = donationType == DonationType.GOODS
                ? goodsDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."))
                : null;
        Donation donation = donationRepository.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));

        if (!req.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to accept this proposal.");
        }
        if (donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED
                || donation.getDonationStatus() == DonationStatus.COMPLETED) {
            throw new BadRequestException("Cannot accept proposal: donation is " + donation.getDonationStatus().name() + ".");
        }
        if (req.getRequestStatus() != RequestStatus.REVISION_PROPOSED
                && !(req.getRequestStatus() == RequestStatus.PENDING && "PROVIDER".equals(req.getInitiatedBy()))) {
            throw new BadRequestException("Request is not awaiting NGO acceptance.");
        }

        int finalQty = req.getRevisedQuantity() != null ? req.getRevisedQuantity() : req.getRequestedQuantity();
        req.setRequestedQuantity(finalQty);
        allocateQuantityOnAccept(donation, foodLock, goodsLock, finalQty);

        req.setRequestStatus(RequestStatus.ACCEPTED);
        req.setRespondedAt(IstClock.now());
        if (dto != null && StringUtils.hasText(dto.responseMessage())) {
            req.setResponseMessage(dto.responseMessage().trim());
        }
        donationRepository.save(donation);
        DonationRequest saved = requestRepository.save(req);

        String pickupContact = StringUtils.hasText(donation.getProvider().getContactPhone())
                ? donation.getProvider().getContactPhone()
                : donation.getProvider().getUser().getPhoneNumber();
        Delivery delivery = deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(saved.getId())
                .orElseGet(Delivery::new);
        delivery.setDonationRequest(saved);
        delivery.setPickupContact(pickupContact);
        delivery.setDeliveryStatus(DeliveryStatus.SCHEDULED);
        Delivery savedDelivery = deliveryRepository.save(delivery);

        auditLogService.logAction(req.getNgo().getUser(), "NGO_ACCEPTED_PROPOSAL", "DONATION_REQUEST",
                saved.getId().toString(), "NGO accepted proposal with quantity " + finalQty);
        return donationMapper.toRequestResponse(saved, savedDelivery);
    }

    @Transactional
    public DonationRequestResponse ngoRejectProposal(UUID requestId, UUID ngoUserId, RespondDonationRequestDto dto) {
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        if (!req.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to reject this proposal.");
        }
        if (req.getRequestStatus() != RequestStatus.REVISION_PROPOSED
                && !(req.getRequestStatus() == RequestStatus.PENDING && "PROVIDER".equals(req.getInitiatedBy()))) {
            throw new BadRequestException("Request is not awaiting NGO decision.");
        }
        req.setRequestStatus(RequestStatus.REJECTED);
        req.setRespondedAt(IstClock.now());
        req.setResponseMessage(dto != null && StringUtils.hasText(dto.responseMessage())
                ? dto.responseMessage().trim() : "Proposal declined by NGO.");
        DonationRequest saved = requestRepository.save(req);
        restoreAvailableIfNoActiveRequests(req.getDonation());
        auditLogService.logAction(req.getNgo().getUser(), "NGO_REJECTED_PROPOSAL", "DONATION_REQUEST",
                saved.getId().toString(), "NGO rejected proposal.");
        return donationMapper.toRequestResponse(saved, null);
    }

    private void allocateQuantityOnAccept(
            Donation donation,
            FoodDonationDetails food,
            GoodsDonationDetails goods,
            int qty
    ) {
        if (donation.getDonationType() == DonationType.FOOD) {
            if (!food.getBestBeforeDatetime().isAfter(IstClock.now())) {
                throw new BadRequestException("Cannot accept request: food donation has passed its best-before deadline.");
            }
            if (qty > food.getRemainingServings()) {
                throw new ConflictException("Cannot accept request: requested servings (" + qty
                        + ") exceed remaining servings (" + food.getRemainingServings() + ").");
            }
            int remaining = food.getRemainingServings() - qty;
            food.setRemainingServings(remaining);
            foodDetailsRepository.save(food);
            donation.setDonationStatus(remaining == 0 ? DonationStatus.ACCEPTED : DonationStatus.AVAILABLE);
        } else {
            if (qty > goods.getRemainingQuantity()) {
                throw new ConflictException("Cannot accept request: requested quantity (" + qty
                        + ") exceed remaining quantity (" + goods.getRemainingQuantity() + ").");
            }
            int remaining = goods.getRemainingQuantity() - qty;
            goods.setRemainingQuantity(remaining);
            goodsDetailsRepository.save(goods);
            donation.setDonationStatus(remaining == 0 ? DonationStatus.ACCEPTED : DonationStatus.AVAILABLE);
        }
    }

    @Transactional
    public DonationRequestResponse cancelRequest(UUID requestId, UUID ngoUserId) {
        UUID donationId = requestRepository.findDonationIdByRequestId(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        DonationType donationType = donationRepository.findDonationTypeById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        FoodDonationDetails foodLock = donationType == DonationType.FOOD
                ? foodDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Food details not found."))
                : null;
        GoodsDonationDetails goodsLock = donationType == DonationType.GOODS
                ? goodsDetailsRepository.findByDonationIdForUpdate(donationId)
                        .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."))
                : null;
        Donation donation = donationRepository.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        DonationRequest req = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));

        if (!req.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to cancel another NGO's request.");
        }

        if (req.getRequestStatus() == RequestStatus.CANCELLED || req.getRequestStatus() == RequestStatus.COMPLETED
                || req.getRequestStatus() == RequestStatus.REJECTED) {
            throw new BadRequestException("Cannot cancel request in status " + req.getRequestStatus().name());
        }

        List<Delivery> allDeliveries = deliveryRepository.findByDonationRequestIdOrderByUpdatedAtDesc(req.getId());
        Delivery latestDelivery = allDeliveries.isEmpty() ? null : allDeliveries.get(0);

        if (req.getRequestStatus() == RequestStatus.ACCEPTED) {
            boolean anyStartedOrDispatched = allDeliveries.stream().anyMatch(d ->
                    d.getDeliveryStatus() == DeliveryStatus.PICKED_UP
                            || d.getDeliveryStatus() == DeliveryStatus.IN_TRANSIT
                            || d.getDeliveryStatus() == DeliveryStatus.DELIVERED
                            || d.getDeliveryStatus() == DeliveryStatus.COMPLETED
                            || (d.getQuantitySent() != null && d.getDeliveryStatus() != DeliveryStatus.CANCELLED));
            if (anyStartedOrDispatched) {
                throw new BadRequestException("Cannot cancel after pickup, dispatch, or delivery has started.");
            }
            if (donationType == DonationType.FOOD) {
                foodLock.setRemainingServings(Math.min(foodLock.getServingsCount(),
                        foodLock.getRemainingServings() + req.getRequestedQuantity()));
                foodDetailsRepository.save(foodLock);
            } else {
                goodsLock.setRemainingQuantity(Math.min(goodsLock.getTotalQuantity(),
                        goodsLock.getRemainingQuantity() + req.getRequestedQuantity()));
                goodsDetailsRepository.save(goodsLock);
            }
            for (Delivery d : allDeliveries) {
                if (d.getDeliveryStatus() != DeliveryStatus.CANCELLED) {
                    d.setDeliveryStatus(DeliveryStatus.CANCELLED);
                    deliveryRepository.save(d);
                }
            }
        }

        req.setRequestStatus(RequestStatus.CANCELLED);
        req.setRespondedAt(IstClock.now());
        DonationRequest saved = requestRepository.save(req);

        restoreAvailableIfNoActiveRequests(donation);
        auditLogService.logAction(req.getNgo().getUser(), "DONATION_REQUEST_CANCELLED", "DONATION_REQUEST",
                saved.getId().toString(), "NGO cancelled donation request.");

        return donationMapper.toRequestResponse(saved, latestDelivery);
    }

    @Transactional(readOnly = true)
    public DonationRequestResponse getRequestById(UUID requestId, AuthenticatedUser viewer) {
        DonationRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation request not found: " + requestId));
        enforceViewerAccess(req, viewer);
        Delivery delivery = deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(req.getId()).orElse(null);
        return donationMapper.toRequestResponse(req, delivery);
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationRequestResponse> getRequestsForDonation(
            UUID donationId, AuthenticatedUser viewer, Pageable pageable
    ) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        if (viewer.getRole() != UserRole.ADMIN
                && viewer.getRole() != UserRole.MANAGER_OWNER
                && !donation.getProvider().getUser().getId().equals(viewer.getId())) {
            throw new ForbiddenActionException("You are not authorised to view requests on another provider's donation.");
        }

        Page<DonationRequest> page = requestRepository.findByDonationIdOrderByRequestedAtDesc(donationId, pageable);
        Map<UUID, Delivery> latestByReqId = buildLatestDeliveryMap(page.getContent());
        return PagedResponse.fromPage(page, req ->
                donationMapper.toRequestResponse(req, latestByReqId.get(req.getId())));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationRequestResponse> getMyNgoRequests(UUID ngoUserId, Pageable pageable) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(ngoUserId);
        Page<DonationRequest> page = requestRepository.findByNgoIdOrderByRequestedAtDesc(ngo.getId(), pageable);
        Map<UUID, Delivery> latestByReqId = buildLatestDeliveryMap(page.getContent());
        return PagedResponse.fromPage(page, req ->
                donationMapper.toRequestResponse(req, latestByReqId.get(req.getId())));
    }

    private Map<UUID, Delivery> buildLatestDeliveryMap(List<DonationRequest> reqs) {
        List<UUID> reqIds = reqs.stream().map(DonationRequest::getId).toList();
        Map<UUID, Delivery> map = new HashMap<>();
        if (!reqIds.isEmpty()) {
            for (Delivery d : deliveryRepository.findByDonationRequestIdInOrderByUpdatedAtDesc(reqIds)) {
                map.putIfAbsent(d.getDonationRequest().getId(), d);
            }
        }
        return map;
    }

    private void restoreAvailableIfNoActiveRequests(Donation donation) {
        boolean hasActive = requestRepository.findByDonationId(donation.getId()).stream()
                .anyMatch(r -> r.getRequestStatus() == RequestStatus.PENDING
                        || r.getRequestStatus() == RequestStatus.REVISION_PROPOSED
                        || r.getRequestStatus() == RequestStatus.ACCEPTED);
        if (!hasActive && donation.getDonationStatus() != DonationStatus.CANCELLED
                && donation.getDonationStatus() != DonationStatus.COMPLETED
                && donation.getDonationStatus() != DonationStatus.EXPIRED) {
            donation.setDonationStatus(DonationStatus.AVAILABLE);
            donationRepository.save(donation);
        }
    }

    private void enforceViewerAccess(DonationRequest req, AuthenticatedUser viewer) {
        if (viewer.getRole() == UserRole.ADMIN || viewer.getRole() == UserRole.MANAGER_OWNER) {
            return;
        }
        boolean isProviderOwner = req.getDonation().getProvider().getUser().getId().equals(viewer.getId());
        boolean isNgoOwner = req.getNgo().getUser().getId().equals(viewer.getId());
        if (!isProviderOwner && !isNgoOwner) {
            throw new ForbiddenActionException("You are not authorised to view this donation request.");
        }
    }
}
