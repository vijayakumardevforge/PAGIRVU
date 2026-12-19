package com.pagirvu.service;

import com.pagirvu.dto.response.*;
import com.pagirvu.entity.*;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.mapper.UserMapper;
import com.pagirvu.repository.*;
import com.pagirvu.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class WorkspaceSyncService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerRepository;
    private final EventProviderDetailsRepository eventDetailsRepository;
    private final NgoProfileRepository ngoRepository;
    private final NgoPaymentDetailsRepository paymentDetailsRepository;
    private final VerificationDocumentRepository documentRepository;
    private final DonationRepository donationRepository;
    private final ResourceRequirementRepository requirementRepository;
    private final DonationRequestRepository requestRepository;
    private final DeliveryRepository deliveryRepository;
    private final DistributionRecordRepository distributionRepository;
    private final MoneyDonationRepository moneyRepository;
    private final AuditLogRepository auditLogRepository;
    private final ContactMessageRepository contactRepository;
    private final UserMapper userMapper;
    private final ProfileMapper profileMapper;
    private final DonationMapper donationMapper;

    public WorkspaceSyncService(
            UserRepository userRepository,
            ProviderProfileRepository providerRepository,
            EventProviderDetailsRepository eventDetailsRepository,
            NgoProfileRepository ngoRepository,
            NgoPaymentDetailsRepository paymentDetailsRepository,
            VerificationDocumentRepository documentRepository,
            DonationRepository donationRepository,
            ResourceRequirementRepository requirementRepository,
            DonationRequestRepository requestRepository,
            DeliveryRepository deliveryRepository,
            DistributionRecordRepository distributionRepository,
            MoneyDonationRepository moneyRepository,
            AuditLogRepository auditLogRepository,
            ContactMessageRepository contactRepository,
            UserMapper userMapper,
            ProfileMapper profileMapper,
            DonationMapper donationMapper
    ) {
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.eventDetailsRepository = eventDetailsRepository;
        this.ngoRepository = ngoRepository;
        this.paymentDetailsRepository = paymentDetailsRepository;
        this.documentRepository = documentRepository;
        this.donationRepository = donationRepository;
        this.requirementRepository = requirementRepository;
        this.requestRepository = requestRepository;
        this.deliveryRepository = deliveryRepository;
        this.distributionRepository = distributionRepository;
        this.moneyRepository = moneyRepository;
        this.auditLogRepository = auditLogRepository;
        this.contactRepository = contactRepository;
        this.userMapper = userMapper;
        this.profileMapper = profileMapper;
        this.donationMapper = donationMapper;
    }

    @Transactional(readOnly = true)
    public WorkspaceSyncResponse syncWorkspace(AuthenticatedUser viewer) {
        User currentUserEntity = userRepository.findById(viewer.getId()).orElseThrow();
        UserSummaryResponse currentUser = userMapper.toSummary(currentUserEntity);

        if (viewer.getRole() == UserRole.ADMIN || viewer.getRole() == UserRole.MANAGER_OWNER) {
            return syncForOversightRole(currentUser, viewer.getRole() == UserRole.ADMIN);
        }
        if (viewer.getRole() == UserRole.PROVIDER) {
            return syncForProvider(currentUser);
        }
        return syncForNgo(currentUser);
    }

    private WorkspaceSyncResponse syncForOversightRole(UserSummaryResponse currentUser, boolean includeDocuments) {
        List<UserSummaryResponse> users = userRepository.findAll().stream().map(userMapper::toSummary).toList();
        Map<UUID, EventProviderDetails> eventByProviderId = eventDetailsRepository.findAll().stream()
                .collect(Collectors.toMap(ev -> ev.getProvider().getId(), Function.identity(), (a, b) -> a));
        List<ProviderProfileResponse> providers = providerRepository.findAll().stream()
                .map(p -> profileMapper.toProviderResponse(p, eventByProviderId.get(p.getId())))
                .toList();
        List<NgoProfileResponse> ngos = ngoRepository.findAll().stream()
                .map(profileMapper::toNgoResponse)
                .toList();
        List<NgoPaymentDetailsResponse> payments = paymentDetailsRepository.findAll().stream()
                .map(p -> profileMapper.toPaymentResponse(p, includeDocuments))
                .toList();
        // Enforce privacy policy: Manager / Owner cannot view or download private identity documents
        List<VerificationDocumentResponse> docs = includeDocuments
                ? documentRepository.findAll().stream().map(profileMapper::toDocumentResponse).toList()
                : List.of();
        List<Donation> allDonations = donationRepository.findAll();
        Map<UUID, Integer> activeRequestCounts = requestRepository.countActivePendingByDonationIds(
                allDonations.stream().map(Donation::getId).toList());
        List<DonationResponse> donations = allDonations.stream()
                .map(d -> donationMapper.toDonationResponse(
                        d, d.getTargetNgo(), activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();
        List<RequirementResponse> requirements = requirementRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(donationMapper::toRequirementResponse)
                .toList();
        List<Delivery> allDeliveries = deliveryRepository.findAll();
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(allDeliveries);
        List<DonationRequestResponse> requests = requestRepository.findAll().stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();
        List<DeliveryResponse> deliveries = allDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = distributionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(donationMapper::toDistributionResponse)
                .toList();
        List<MoneyDonationResponse> money = moneyRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();
        List<AuditLogResponse> audits = auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 100))
                .getContent().stream()
                .map(profileMapper::toAuditLogResponse)
                .toList();
        List<ContactMessageResponse> contacts = contactRepository.findAllByOrderBySubmittedAtDesc().stream()
                .map(donationMapper::toContactMessageResponse)
                .toList();

        return new WorkspaceSyncResponse(
                currentUser, users, providers, ngos, payments, docs,
                donations, requirements, requests, deliveries, distributions, money, audits, contacts
        );
    }

    private WorkspaceSyncResponse syncForProvider(UserSummaryResponse currentUser) {
        ProviderProfile me = providerRepository.findByUserId(currentUser.id()).orElseThrow();
        EventProviderDetails ev = me.isIndividualOrganizer()
                ? eventDetailsRepository.findByProviderId(me.getId()).orElse(null)
                : null;
        boolean isVerifiedAndActive = me.getVerificationStatus() == VerificationStatus.VERIFIED
                && me.getUser().getAccountStatus() == AccountStatus.ACTIVE;

        List<ProviderProfileResponse> providers = List.of(profileMapper.toProviderResponse(me, ev));
        List<VerificationDocumentResponse> docs = documentRepository.findByProviderIdOrderByUploadedAtDesc(me.getId())
                .stream().map(profileMapper::toDocumentResponse).toList();

        List<Donation> myDonations = donationRepository
                .findByProviderIdOrderByCreatedAtDesc(me.getId(), Pageable.unpaged())
                .getContent();
        Map<UUID, Integer> activeRequestCounts = requestRepository.countActivePendingByDonationIds(
                myDonations.stream().map(Donation::getId).toList());
        List<DonationResponse> donations = myDonations.stream()
                .map(d -> donationMapper.toDonationResponse(
                        d, d.getTargetNgo(), activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();

        List<RequirementResponse> requirements = isVerifiedAndActive
                ? requirementRepository.findAllByOrderByCreatedAtDesc().stream()
                        .map(donationMapper::toRequirementResponse)
                        .toList()
                : List.of();

        List<Delivery> myDeliveries = deliveryRepository
                .findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(me.getId());
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(myDeliveries);

        List<DonationRequest> myDonationRequests = requestRepository
                .findByDonation_Provider_IdOrderByRequestedAtDesc(me.getId());
        List<DonationRequestResponse> requests = myDonationRequests.stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();

        List<DeliveryResponse> deliveries = myDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = distributionRepository
                .findByDelivery_DonationRequest_Donation_Provider_IdOrderByCreatedAtDesc(me.getId()).stream()
                .map(donationMapper::toDistributionResponse)
                .toList();
        List<MoneyDonation> myMoneyEntities = moneyRepository.findByDonorProviderIdOrderByCreatedAtDesc(me.getId());
        List<MoneyDonationResponse> money = myMoneyEntities.stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();

        // Verified NGOs (only visible to verified+active providers) + NGOs linked via existing requests/money
        Set<UUID> visibleNgoIds = new LinkedHashSet<>();
        List<NgoProfile> verifiedNgos = isVerifiedAndActive
                ? ngoRepository.findByVerificationStatusAndUser_AccountStatusOrderByTrustNameAsc(
                        VerificationStatus.VERIFIED, AccountStatus.ACTIVE)
                : List.of();
        verifiedNgos.forEach(n -> visibleNgoIds.add(n.getId()));
        myDonationRequests.forEach(r -> visibleNgoIds.add(r.getNgo().getId()));
        myMoneyEntities.forEach(m -> visibleNgoIds.add(m.getNgo().getId()));

        List<NgoProfileResponse> ngos = visibleNgoIds.isEmpty()
                ? List.of()
                : ngoRepository.findAllById(visibleNgoIds).stream()
                        .map(profileMapper::toNgoResponse)
                        .toList();
        List<NgoPaymentDetailsResponse> payments = visibleNgoIds.isEmpty()
                ? List.of()
                : paymentDetailsRepository.findByNgoIdIn(visibleNgoIds).stream()
                        .map(p -> profileMapper.toPaymentResponse(p, true))
                        .toList();

        List<AuditLogResponse> myAudits = auditLogRepository
                .findScopedLogs(currentUser.id(), me.getId().toString(), PageRequest.of(0, 100))
                .getContent().stream()
                .map(profileMapper::toAuditLogResponse)
                .toList();

        return new WorkspaceSyncResponse(
                currentUser, List.of(currentUser), providers, ngos, payments, docs,
                donations, requirements, requests, deliveries, distributions, money, myAudits, List.of()
        );
    }

    private WorkspaceSyncResponse syncForNgo(UserSummaryResponse currentUser) {
        NgoProfile me = ngoRepository.findByUserId(currentUser.id()).orElseThrow();
        boolean isVerifiedAndActive = me.getVerificationStatus() == VerificationStatus.VERIFIED
                && me.getUser().getAccountStatus() == AccountStatus.ACTIVE;
        List<VerificationDocumentResponse> docs = documentRepository.findByNgoIdOrderByUploadedAtDesc(me.getId())
                .stream().map(profileMapper::toDocumentResponse).toList();

        List<NgoPaymentDetailsResponse> payments = paymentDetailsRepository.findByNgoId(me.getId())
                .map(p -> List.of(profileMapper.toPaymentResponse(p, true)))
                .orElse(List.of());

        List<DonationRequest> myNgoRequests = requestRepository.findByNgo_IdOrderByRequestedAtDesc(me.getId());
        Set<UUID> myRequestedDonationIds = new LinkedHashSet<>();
        myNgoRequests.forEach(r -> myRequestedDonationIds.add(r.getDonation().getId()));

        List<Donation> visibleDonations = donationRepository.findAll().stream()
                .filter(d -> myRequestedDonationIds.contains(d.getId())
                        || ((d.getTargetNgo() == null || d.getTargetNgo().getId().equals(me.getId()))
                                && isVerifiedAndActive
                                && d.getProvider().getVerificationStatus() == VerificationStatus.VERIFIED
                                && d.getProvider().getUser().getAccountStatus() == AccountStatus.ACTIVE
                                && donationMapper.isNgoEligibleForFoodDonation(d, me)))
                .toList();

        Map<UUID, Integer> activeRequestCounts = requestRepository.countActivePendingByDonationIds(
                visibleDonations.stream().map(Donation::getId).toList());

        // Include same-district priority sorting while respecting donor cross-district transport range
        List<DonationResponse> donations = visibleDonations.stream()
                .sorted(Comparator
                        .comparing((Donation d) -> !d.getDistrict().getId().equals(me.getDistrict().getId()))
                        .thenComparing(Donation::getCreatedAt, Comparator.reverseOrder()))
                .map(d -> donationMapper.toDonationResponse(
                        d,
                        d.getDonationType() == DonationType.FOOD ? me : null,
                        activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();

        Set<UUID> visibleProviderIds = new LinkedHashSet<>();
        visibleDonations.forEach(d -> visibleProviderIds.add(d.getProvider().getId()));
        List<MoneyDonation> myMoney = moneyRepository.findByNgoIdOrderByCreatedAtDesc(me.getId());
        myMoney.forEach(m -> visibleProviderIds.add(m.getDonorProvider().getId()));

        List<ProviderProfileResponse> providers = visibleProviderIds.isEmpty()
                ? List.of()
                : providerRepository.findAllById(visibleProviderIds).stream()
                        .map(p -> profileMapper.toProviderResponse(p, null)) // Never expose event private details to NGOs
                        .toList();

        List<RequirementResponse> requirements = requirementRepository.findByNgoIdOrderByCreatedAtDesc(me.getId())
                .stream().map(donationMapper::toRequirementResponse).toList();

        List<Delivery> myDeliveries = deliveryRepository
                .findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(me.getId());
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(myDeliveries);

        List<DonationRequestResponse> requests = myNgoRequests.stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();

        List<DeliveryResponse> deliveries = myDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = distributionRepository
                .findByNgoIdOrderByCreatedAtDesc(me.getId()).stream()
                .map(donationMapper::toDistributionResponse)
                .toList();
        List<MoneyDonationResponse> money = myMoney.stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();

        List<AuditLogResponse> myAudits = auditLogRepository
                .findScopedLogs(currentUser.id(), me.getId().toString(), PageRequest.of(0, 100))
                .getContent().stream()
                .map(profileMapper::toAuditLogResponse)
                .toList();

        return new WorkspaceSyncResponse(
                currentUser, List.of(currentUser), providers, List.of(profileMapper.toNgoResponse(me)),
                payments, docs, donations, requirements, requests, deliveries, distributions,
                money, myAudits, List.of()
        );
    }

    private Map<UUID, Delivery> buildLatestDeliveryMap(List<Delivery> deliveries) {
        Map<UUID, Delivery> map = new HashMap<>();
        for (Delivery d : deliveries) {
            UUID reqId = d.getDonationRequest().getId();
            Delivery existing = map.get(reqId);
            if (existing == null || d.getUpdatedAt().isAfter(existing.getUpdatedAt())) {
                map.put(reqId, d);
            }
        }
        return map;
    }
}
