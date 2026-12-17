package com.pagirvu.service;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.*;
import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.exception.BadRequestException;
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
        long verifiedProviders = providerProfileRepository.findByVerificationStatus(
                VerificationStatus.VERIFIED, org.springframework.data.domain.Pageable.unpaged()).getTotalElements();
        long verifiedNgos = ngoProfileRepository.findByVerificationStatusOrderByTrustNameAsc(
                VerificationStatus.VERIFIED).size();
        long foodServings = donationRepository.findAll().stream()
                .filter(d -> d.getDonationType() == DonationType.FOOD && d.getFoodDetails() != null)
                .mapToLong(d -> d.getFoodDetails().getServingsCount())
                .sum();
        long goodsUnits = donationRepository.findAll().stream()
                .filter(d -> d.getDonationType() == DonationType.GOODS && d.getGoodsDetails() != null)
                .mapToLong(d -> d.getGoodsDetails().getTotalQuantity())
                .sum();
        BigDecimal confirmedMoney = moneyRepository.findAll().stream()
                .filter(m -> m.getConfirmationStatus() == MoneyConfirmationStatus.CONFIRMED && m.getConfirmedAmount() != null)
                .map(MoneyDonation::getConfirmedAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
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

        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Provider account must be verified by an Admin and active before responding to NGO requirements.");
        }
        Donation donation = donationRepository.findByIdForUpdate(reqDto.donationId())
                .orElseThrow(() -> new ResourceNotFoundException("Donation listing not found: " + reqDto.donationId()));
        if (!donation.getProvider().getId().equals(provider.getId())) {
            throw new ForbiddenActionException("You can only respond using your own donation listings.");
        }
        if (donation.getDonationType() != requirement.getDonationType()) {
            throw new BadRequestException("Donation type must match the NGO requirement type.");
        }
        if (donation.getTargetNgo() != null
                && !donation.getTargetNgo().getId().equals(requirement.getNgo().getId())) {
            throw new BadRequestException("This donation listing is directed to a different NGO.");
        }
        if (donation.getDonationType() == DonationType.FOOD) {
            FoodDonationDetails food = foodDetailsRepository.findByDonationIdForUpdate(donation.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Food details not found."));
            if (reqDto.proposedQuantity() > food.getRemainingServings()) {
                throw new BadRequestException("Proposed servings exceed remaining servings (" + food.getRemainingServings() + ").");
            }
        } else {
            GoodsDonationDetails goods = goodsDetailsRepository.findByDonationIdForUpdate(donation.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Goods details not found."));
            if (reqDto.proposedQuantity() > goods.getRemainingQuantity()) {
                throw new BadRequestException("Proposed quantity exceeds remaining goods (" + goods.getRemainingQuantity() + ").");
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
        Delivery delivery = deliveryRepository.findById(dto.deliveryId())
                .orElseThrow(() -> new ResourceNotFoundException("Delivery/handover record not found."));

        if (!delivery.getDonationRequest().getNgo().getId().equals(ngo.getId())) {
            throw new ForbiddenActionException("You can only record beneficiary distributions for your own NGO receipts.");
        }
        if (delivery.getDeliveryStatus() != DeliveryStatus.DELIVERED
                && delivery.getDeliveryStatus() != DeliveryStatus.COMPLETED) {
            throw new BadRequestException("Beneficiary distribution can only be logged after NGO confirms receipt.");
        }

        int receivedMax = delivery.getQuantityReceived() != null
                ? delivery.getQuantityReceived()
                : delivery.getDonationRequest().getRequestedQuantity();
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
        if (!ngo.isAcceptsMoneyDonations()) {
            throw new BadRequestException("This trust has not enabled direct money donations.");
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
        if (decision != MoneyConfirmationStatus.CONFIRMED && decision != MoneyConfirmationStatus.DISPUTED) {
            throw new BadRequestException("Decision must be CONFIRMED or DISPUTED.");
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
