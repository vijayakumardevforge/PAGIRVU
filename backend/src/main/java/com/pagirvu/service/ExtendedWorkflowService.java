package com.pagirvu.service;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.*;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class ExtendedWorkflowService {

    private final ResourceRequirementRepository requirementRepository;
    private final DistributionRecordRepository distributionRepository;
    private final MoneyDonationRepository moneyRepository;
    private final ContactMessageRepository contactRepository;
    private final DeliveryRepository deliveryRepository;
    private final DonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final FoodDonationDetailsRepository foodDetailsRepository;
    private final GoodsDonationDetailsRepository goodsDetailsRepository;
    private final ProviderService providerService;
    private final NgoService ngoService;
    private final NgoProfileRepository ngoProfileRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final AuditLogService auditLogService;
    private final DonationMapper donationMapper;

    public ExtendedWorkflowService(
            ResourceRequirementRepository requirementRepository,
            DistributionRecordRepository distributionRepository,
            MoneyDonationRepository moneyRepository,
            ContactMessageRepository contactRepository,
            DeliveryRepository deliveryRepository,
            DonationRepository donationRepository,
            DonationRequestRepository requestRepository,
            FoodDonationDetailsRepository foodDetailsRepository,
            GoodsDonationDetailsRepository goodsDetailsRepository,
            ProviderService providerService,
            NgoService ngoService,
            NgoProfileRepository ngoProfileRepository,
            ProviderProfileRepository providerProfileRepository,
            AuditLogService auditLogService,
            DonationMapper donationMapper
    ) {
        this.requirementRepository = requirementRepository;
        this.distributionRepository = distributionRepository;
        this.moneyRepository = moneyRepository;
        this.contactRepository = contactRepository;
        this.deliveryRepository = deliveryRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.foodDetailsRepository = foodDetailsRepository;
        this.goodsDetailsRepository = goodsDetailsRepository;
        this.providerService = providerService;
        this.ngoService = ngoService;
        this.ngoProfileRepository = ngoProfileRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.auditLogService = auditLogService;
        this.donationMapper = donationMapper;
    }

    @Transactional(readOnly = true)
    public PublicSummaryResponse getPublicSummary() {
        List<Object[]> rows = donationRepository.fetchPublicSummaryAggregates(
                VerificationStatus.VERIFIED.name(),
                MoneyConfirmationStatus.CONFIRMED.name()
        );
        if (rows.isEmpty()) {
            return new PublicSummaryResponse(0L, 0L, 0L, 0L, BigDecimal.ZERO);
        }
        Object[] row = rows.get(0);
        long verifiedProviders = ((Number) row[0]).longValue();
        long verifiedNgos = ((Number) row[1]).longValue();
        long foodServings = ((Number) row[2]).longValue();
        long goodsUnits = ((Number) row[3]).longValue();
        BigDecimal confirmedMoney = row[4] instanceof BigDecimal bd
                ? bd
                : (row[4] != null ? new BigDecimal(row[4].toString()) : BigDecimal.ZERO);
        return new PublicSummaryResponse(verifiedProviders, verifiedNgos, foodServings, goodsUnits, confirmedMoney);
    }

    @Transactional
    public ContactMessageResponse submitContactMessage(CreateContactMessageRequest req) {
        ContactMessage msg = new ContactMessage();
        msg.setName(req.name().trim());
        msg.setEmail(req.email().trim().toLowerCase());
        msg.setOrganisationName(StringUtils.hasText(req.organisationName()) ? req.organisationName().trim() : null);
        msg.setSubject(req.subject().trim());
        msg.setMessage(req.message().trim());
        ContactMessage saved = contactRepository.save(msg);
        return donationMapper.toContactMessageResponse(saved);
    }

    @Transactional
    public RequirementResponse createRequirement(UUID ngoUserId, CreateRequirementRequest req) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(ngoUserId);
        if (ngo.getVerificationStatus() != VerificationStatus.VERIFIED
                || ngo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Trust / NGO account must be verified by an Admin and active before publishing requirements.");
        }
        if (req.donationType() == DonationType.FOOD) {
            FoodDonationService.validateFoodUnitNotKgOrLiters(req.quantityUnit());
        }
        if (req.requiredDate().isBefore(IstClock.today())) {
            throw new BadRequestException("Required date cannot be in the past.");
        }

        ResourceRequirement entity = new ResourceRequirement();
        entity.setNgo(ngo);
        entity.setDonationType(req.donationType());
        entity.setTitle(req.title().trim());
        entity.setMealCategory(req.mealCategory());
        entity.setGoodsCategory(req.goodsCategory());
        entity.setDescription(StringUtils.hasText(req.description()) ? req.description().trim() : null);
        entity.setRequiredQuantity(req.requiredQuantity());
        entity.setEstimatedPeople(req.estimatedPeople() != null ? req.estimatedPeople() : req.requiredQuantity());
        entity.setQuantityUnit(req.donationType() == DonationType.FOOD ? "SERVINGS" : req.quantityUnit().trim().toUpperCase());
        entity.setRequiredDate(req.requiredDate());
        entity.setLocation(req.location().trim());
        entity.setNotes(StringUtils.hasText(req.notes()) ? req.notes().trim() : null);
        entity.setStatus(RequirementStatus.OPEN);

        ResourceRequirement saved = requirementRepository.save(entity);
        auditLogService.logAction(ngo.getUser(), "REQUIREMENT_CREATED", "RESOURCE_REQUIREMENT",
                saved.getId().toString(), "NGO published " + req.donationType() + " requirement.");
        return donationMapper.toRequirementResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<RequirementResponse> listRequirements(AuthenticatedUser viewer, DonationType type) {
        List<ResourceRequirement> list;
        if (viewer.getRole() == UserRole.NGO) {
            NgoProfile ngo = ngoService.getNgoEntityByUserId(viewer.getId());
            list = requirementRepository.findByNgoIdOrderByCreatedAtDesc(ngo.getId());
        } else if (viewer.getRole() == UserRole.PROVIDER) {
            ProviderProfile provider = providerService.getProviderEntityByUserId(viewer.getId());
            if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                    || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
                return List.of();
            }
            list = type != null
                    ? requirementRepository.findByDonationTypeOrderByCreatedAtDesc(type)
                    : requirementRepository.findAllByOrderByCreatedAtDesc();
        } else {
            list = type != null
                    ? requirementRepository.findByDonationTypeOrderByCreatedAtDesc(type)
                    : requirementRepository.findAllByOrderByCreatedAtDesc();
        }
        return list.stream().map(donationMapper::toRequirementResponse).toList();
    }

    @Transactional
    public RequirementResponse closeRequirement(UUID requirementId, UUID ngoUserId) {
        ResourceRequirement entity = requirementRepository.findById(requirementId)
                .orElseThrow(() -> new ResourceNotFoundException("Requirement not found: " + requirementId));
        if (!entity.getNgo().getUser().getId().equals(ngoUserId)) {
            throw new ForbiddenActionException("You are not authorised to close another NGO's requirement.");
        }
        entity.setStatus(RequirementStatus.CLOSED);
        ResourceRequirement saved = requirementRepository.save(entity);
        return donationMapper.toRequirementResponse(saved);
    }

    @Transactional
    public DonationRequestResponse respondToRequirement(
            UUID requirementId, UUID providerUserId, RespondToRequirementRequest reqDto
    ) {
        ResourceRequirement requirement = requirementRepository.findById(requirementId)
                .orElseThrow(() -> new ResourceNotFoundException("Requirement not found: " + requirementId));
        if (requirement.getStatus() == RequirementStatus.CLOSED || requirement.getStatus() == RequirementStatus.FULFILLED) {
            throw new BadRequestException("This NGO requirement is already " + requirement.getStatus().name());
        }
        if (requirement.getRequiredDate().isBefore(IstClock.today())) {
            throw new BadRequestException("This NGO requirement date has already passed.");
        }
        NgoProfile requirementNgo = requirement.getNgo();
        if (requirementNgo.getVerificationStatus() != VerificationStatus.VERIFIED
                || requirementNgo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("The target NGO must be verified and active.");
        }

        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Provider account must be verified by an Admin and active before responding to NGO requirements.");
        }

        DonationType donationType = donationRepository.findDonationTypeById(reqDto.donationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation listing not found: " + reqDto.donationId()));
        FoodDonationDetails foodLock = donationType == DonationType.FOOD
                ? foodDetailsRepository.findByDonationIdForUpdate(reqDto.donationId())
                        .orElseThrow(() -> new ResourceNotFoundException("Food details not found."))
                : null;
        GoodsDonationDetails goodsLock = donationType == DonationType.GOODS
                ? goodsDetailsRepository.findByDonationIdForUpdate(reqDto.donationId())
                        .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."))
                : null;
        Donation donation = donationRepository.findByIdForUpdate(reqDto.donationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation listing not found: " + reqDto.donationId()));

        if (!donation.getProvider().getId().equals(provider.getId())) {
            throw new ForbiddenActionException("You can only respond using your own donation listings.");
        }
        if (donation.getDonationStatus() != DonationStatus.AVAILABLE
                && donation.getDonationStatus() != DonationStatus.REQUESTED) {
            throw new BadRequestException("Donation is not open for fulfilment offers (current status: "
                    + donation.getDonationStatus().name() + ").");
        }
        if (donationType != requirement.getDonationType()) {
            throw new BadRequestException("Donation type must match the NGO requirement type.");
        }
        if (donation.getTargetNgo() != null
                && !donation.getTargetNgo().getId().equals(requirementNgo.getId())) {
            throw new BadRequestException("This donation listing is directed to a different NGO.");
        }
        boolean duplicate = requestRepository.existsByDonationIdAndNgoIdAndRequestStatusIn(
                donation.getId(), requirementNgo.getId(),
                List.of(RequestStatus.PENDING, RequestStatus.REVISION_PROPOSED, RequestStatus.ACCEPTED));
        if (duplicate) {
            throw new ConflictException("An active request or offer already exists between this donation and NGO.");
        }

        if (donationType == DonationType.FOOD) {
            if (!foodLock.getBestBeforeDatetime().isAfter(IstClock.now())) {
                throw new BadRequestException("Cannot respond with an expired food listing: best-before deadline has passed.");
            }
            if (!donationMapper.isNgoEligibleForFoodDonation(donation, requirementNgo)) {
                throw new BadRequestException(
                        "This food listing is outside the NGO's district or transport distance range.");
            }
            if (reqDto.proposedQuantity() > foodLock.getRemainingServings()) {
                throw new BadRequestException("Proposed servings exceed remaining servings (" + foodLock.getRemainingServings() + ").");
            }
        } else {
            if (reqDto.proposedQuantity() > goodsLock.getRemainingQuantity()) {
                throw new BadRequestException("Proposed quantity exceed remaining goods (" + goodsLock.getRemainingQuantity() + ").");
            }
        }

        DonationRequest req = new DonationRequest();
        req.setDonation(donation);
        req.setNgo(requirement.getNgo());
        req.setRequirement(requirement);
        req.setInitiatedBy("PROVIDER");
        req.setRequestedQuantity(reqDto.proposedQuantity());
        req.setRequestMessage(StringUtils.hasText(reqDto.note()) ? reqDto.note().trim() : "Provider offered fulfilment");
        req.setRequestStatus(RequestStatus.PENDING);

        if (donation.getDonationStatus() == DonationStatus.AVAILABLE) {
            donation.setDonationStatus(DonationStatus.REQUESTED);
            donationRepository.save(donation);
        }

        DonationRequest saved = requestRepository.save(req);
        auditLogService.logAction(provider.getUser(), "PROVIDER_OFFERED_REQUIREMENT", "DONATION_REQUEST",
                saved.getId().toString(), "Provider offered quantity " + reqDto.proposedQuantity() + " for requirement.");

        return donationMapper.toRequestResponse(saved, null);
    }

    @Transactional
    public DistributionRecordResponse createDistributionRecord(UUID ngoUserId, CreateDistributionRequest dto) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(ngoUserId);
        Delivery delivery = deliveryRepository.findByIdForUpdate(dto.deliveryId())
                .orElseThrow(() -> new ResourceNotFoundException("Delivery/handover record not found."));

        if (!delivery.getDonationRequest().getNgo().getId().equals(ngo.getId())) {
            throw new ForbiddenActionException("You can only record beneficiary distributions for your own NGO receipts.");
        }
        if (delivery.getDeliveryStatus() != DeliveryStatus.DELIVERED
                && delivery.getDeliveryStatus() != DeliveryStatus.COMPLETED) {
            throw new BadRequestException("Beneficiary distribution can only be logged after NGO confirms receipt.");
        }

        int receivedMax;
        if (delivery.getQuantityReceived() != null) {
            receivedMax = delivery.getQuantityReceived();
        } else if (delivery.getQuantitySent() != null) {
            receivedMax = delivery.getQuantitySent();
        } else {
            throw new BadRequestException("Please confirm received handover quantity before recording beneficiary distributions.");
        }
        if (receivedMax <= 0) {
            throw new BadRequestException("No received units are available to distribute for this batch (0 received).");
        }
        int alreadyDistributed = distributionRepository.findByDeliveryId(delivery.getId()).stream()
                .mapToInt(DistributionRecord::getDistributedQuantity)
                .sum();
        if (alreadyDistributed + dto.distributedQuantity() > receivedMax) {
            throw new BadRequestException("Distributed total cannot exceed confirmed received quantity (" + receivedMax + ").");
        }

        DistributionRecord rec = new DistributionRecord();
        rec.setDelivery(delivery);
        rec.setNgo(ngo);
        rec.setDonationType(delivery.getDonationRequest().getDonation().getDonationType());
        rec.setDistributedQuantity(dto.distributedQuantity());
        rec.setDistributionDate(dto.distributionDate());
        rec.setBeneficiarySummary(dto.beneficiarySummary().trim());
        rec.setNotes(StringUtils.hasText(dto.notes()) ? dto.notes().trim() : null);

        DistributionRecord saved = distributionRepository.save(rec);
        auditLogService.logAction(ngo.getUser(), "DISTRIBUTION_RECORDED", "DISTRIBUTION_RECORD",
                saved.getId().toString(), "Recorded beneficiary distribution of " + dto.distributedQuantity());
        return donationMapper.toDistributionResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<DistributionRecordResponse> listDistributions(AuthenticatedUser viewer) {
        List<DistributionRecord> records;
        if (viewer.getRole() == UserRole.ADMIN || viewer.getRole() == UserRole.MANAGER_OWNER) {
            records = distributionRepository.findAllByOrderByCreatedAtDesc();
        } else if (viewer.getRole() == UserRole.NGO) {
            NgoProfile ngo = ngoService.getNgoEntityByUserId(viewer.getId());
            records = distributionRepository.findByNgoIdOrderByCreatedAtDesc(ngo.getId());
        } else {
            ProviderProfile provider = providerService.getProviderEntityByUserId(viewer.getId());
            records = distributionRepository.findByDelivery_DonationRequest_Donation_Provider_IdOrderByCreatedAtDesc(
                    provider.getId());
        }
        return records.stream().map(donationMapper::toDistributionResponse).toList();
    }

    @Transactional
    public MoneyDonationResponse recordMoneyDonation(UUID providerUserId, CreateMoneyDonationRequest dto) {
        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Provider account must be verified by an Admin and active before recording money donations.");
        }
        NgoProfile ngo = ngoService.getNgoEntityById(dto.ngoId());
        if (ngo.getVerificationStatus() != VerificationStatus.VERIFIED
                || ngo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Money donations can only be logged for verified, active trusts/NGOs.");
        }
        if (!ngo.isAcceptsMoneyDonations()) {
            throw new BadRequestException("This trust has not enabled direct money donations.");
        }
        if (dto.contributionDate().isAfter(IstClock.today())) {
            throw new BadRequestException("Contribution date cannot be in the future.");
        }

        MoneyDonation m = new MoneyDonation();
        m.setDonorProvider(provider);
        m.setNgo(ngo);
        m.setReportedAmount(dto.reportedAmount());
        m.setCurrency(StringUtils.hasText(dto.currency()) ? dto.currency().trim().toUpperCase() : "INR");
        m.setContributionDate(dto.contributionDate());
        m.setReferenceNote(dto.referenceNote().trim());
        m.setDonorNote(StringUtils.hasText(dto.donorNote()) ? dto.donorNote().trim() : null);
        m.setConfirmationStatus(MoneyConfirmationStatus.REPORTED);

        MoneyDonation saved = moneyRepository.save(m);
        auditLogService.logAction(provider.getUser(), "MONEY_CONTRIBUTION_REPORTED", "MONEY_DONATION",
                saved.getId().toString(), "Provider logged external payment reference " + saved.getReferenceNote());
        return donationMapper.toMoneyDonationResponse(saved);
    }

    @Transactional
    public MoneyDonationResponse decideMoneyDonation(
            UUID moneyId, UUID ngoUserId, MoneyConfirmationStatus decision, DecideMoneyDonationRequest dto
    ) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(ngoUserId);
        MoneyDonation m = moneyRepository.findById(moneyId)
                .orElseThrow(() -> new ResourceNotFoundException("Money donation record not found."));
        if (!m.getNgo().getId().equals(ngo.getId())) {
            throw new ForbiddenActionException("You are not authorised to confirm/dispute another NGO's money record.");
        }
        if (m.getConfirmationStatus() != MoneyConfirmationStatus.REPORTED) {
            throw new BadRequestException("This contribution record has already been marked as "
                    + m.getConfirmationStatus().name() + " and cannot be modified again.");
        }
        if (decision != MoneyConfirmationStatus.CONFIRMED && decision != MoneyConfirmationStatus.DISPUTED) {
            throw new BadRequestException("Decision must be CONFIRMED or DISPUTED.");
        }
        if (decision == MoneyConfirmationStatus.CONFIRMED
                && (dto.confirmedAmount() == null || dto.confirmedAmount().compareTo(BigDecimal.ONE) < 0)) {
            throw new BadRequestException("Confirmed amount must be at least 1.00 when confirming receipt.");
        }
        m.setConfirmationStatus(decision);
        m.setConfirmedAmount(decision == MoneyConfirmationStatus.CONFIRMED ? dto.confirmedAmount() : BigDecimal.ZERO);
        m.setNgoNote(StringUtils.hasText(dto.ngoNote()) ? dto.ngoNote().trim() : null);
        m.setConfirmedAt(IstClock.now());

        MoneyDonation saved = moneyRepository.save(m);
        auditLogService.logAction(ngo.getUser(), "MONEY_CONTRIBUTION_" + decision.name(), "MONEY_DONATION",
                saved.getId().toString(), "NGO marked external money log as " + decision.name());
        return donationMapper.toMoneyDonationResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<MoneyDonationResponse> listMoneyDonations(AuthenticatedUser viewer) {
        List<MoneyDonation> list;
        if (viewer.getRole() == UserRole.ADMIN || viewer.getRole() == UserRole.MANAGER_OWNER) {
            list = moneyRepository.findAllByOrderByCreatedAtDesc();
        } else if (viewer.getRole() == UserRole.PROVIDER) {
            ProviderProfile provider = providerService.getProviderEntityByUserId(viewer.getId());
            list = moneyRepository.findByDonorProviderIdOrderByCreatedAtDesc(provider.getId());
        } else {
            NgoProfile ngo = ngoService.getNgoEntityByUserId(viewer.getId());
            list = moneyRepository.findByNgoIdOrderByCreatedAtDesc(ngo.getId());
        }
        return list.stream().map(donationMapper::toMoneyDonationResponse).toList();
    }
}
