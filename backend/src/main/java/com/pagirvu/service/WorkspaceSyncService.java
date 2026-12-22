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
        UserSummaryResponse currentUser = viewer.toUserSummary();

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
        Map<UUID, EventProviderDetails> eventByProviderId = eventDetailsRepository.findAllWithDistrict().stream()
                .collect(Collectors.toMap(ev -> ev.getProvider().getId(), Function.identity(), (a, b) -> a));
        List<ProviderProfileResponse> providers = providerRepository.findAllWithDetails().stream()
                .map(p -> profileMapper.toProviderResponse(p, eventByProviderId.get(p.getId())))
                .toList();
        List<NgoProfileResponse> ngos = ngoRepository.findAllWithDetails().stream()
                .map(profileMapper::toNgoResponse)
                .toList();
        List<NgoPaymentDetailsResponse> payments = paymentDetailsRepository.findAllWithNgo().stream()
                .map(p -> profileMapper.toPaymentResponse(p, includeDocuments))
                .toList();
        // Enforce privacy policy: Manager / Owner cannot view or download private identity documents
        List<VerificationDocumentResponse> docs = includeDocuments
                ? documentRepository.findAll().stream().map(profileMapper::toDocumentResponse).toList()
                : List.of();
        List<Donation> allDonations = donationRepository.findAllWithDetails();
        Map<UUID, Integer> activeRequestCounts = requestRepository.countActivePendingByDonationIds(
                allDonations.stream().map(Donation::getId).toList());
        List<DonationResponse> donations = allDonations.stream()
                .map(d -> donationMapper.toDonationResponse(
                        d, d.getTargetNgo(), activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();
        List<RequirementResponse> requirements = requirementRepository.findAllWithNgoOrderByCreatedAtDesc().stream()
                .map(donationMapper::toRequirementResponse)
                .toList();
        List<Delivery> allDeliveries = deliveryRepository.findAllWithDetails();
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(allDeliveries);
        List<DonationRequestResponse> requests = requestRepository.findAllWithDetails().stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();
        List<DeliveryResponse> deliveries = allDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = distributionRepository.findAllWithDetails().stream()
                .map(donationMapper::toDistributionResponse)
                .toList();
        List<MoneyDonationResponse> money = moneyRepository.findAllWithDetails().stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();
        List<AuditLogResponse> audits = auditLogRepository.findRecentWithActor(PageRequest.of(0, 100))
                .stream()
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

        List<Donation> myDonations = donationRepository.findByProviderIdWithDetails(me.getId());
        Map<UUID, Integer> activeRequestCounts = requestRepository.countActivePendingByDonationIds(
                myDonations.stream().map(Donation::getId).toList());
        List<DonationResponse> donations = myDonations.stream()
                .map(d -> donationMapper.toDonationResponse(
                        d, d.getTargetNgo(), activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();

        List<RequirementResponse> requirements = isVerifiedAndActive
                ? requirementRepository.findAllWithNgoOrderByCreatedAtDesc().stream()
                        .map(donationMapper::toRequirementResponse)
                        .toList()
                : List.of();

        List<Delivery> myDeliveries = myDonations.isEmpty()
                ? List.of()
                : deliveryRepository.findByProviderIdWithDetails(me.getId());
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(myDeliveries);

        List<DonationRequest> myDonationRequests = myDonations.isEmpty()
                ? List.of()
                : requestRepository.findByProviderIdWithDetails(me.getId());
        List<DonationRequestResponse> requests = myDonationRequests.stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();

        List<DeliveryResponse> deliveries = myDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = myDonations.isEmpty()
                ? List.of()
                : distributionRepository.findByProviderIdWithDetails(me.getId()).stream()
                        .map(donationMapper::toDistributionResponse)
                        .toList();
        List<MoneyDonation> myMoneyEntities = moneyRepository.findByDonorProviderIdWithDetails(me.getId());
        List<MoneyDonationResponse> money = myMoneyEntities.stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();

        // Verified NGOs (only visible to verified+active providers) + NGOs linked via existing requests/money
        Map<UUID, NgoProfile> visibleNgoById = new LinkedHashMap<>();
        if (isVerifiedAndActive) {
            ngoRepository.findVerifiedActiveWithDetails(VerificationStatus.VERIFIED, AccountStatus.ACTIVE)
                    .forEach(n -> visibleNgoById.put(n.getId(), n));
        }
        Set<UUID> missingNgoIds = new LinkedHashSet<>();
        myDonationRequests.forEach(r -> {
            if (!visibleNgoById.containsKey(r.getNgo().getId())) {
                missingNgoIds.add(r.getNgo().getId());
            }
        });
        myMoneyEntities.forEach(m -> {
            if (!visibleNgoById.containsKey(m.getNgo().getId())) {
                missingNgoIds.add(m.getNgo().getId());
            }
        });
        if (!missingNgoIds.isEmpty()) {
            ngoRepository.findByIdInWithDetails(missingNgoIds).forEach(n -> visibleNgoById.put(n.getId(), n));
        }

        List<NgoProfileResponse> ngos = visibleNgoById.values().stream()
                .map(profileMapper::toNgoResponse)
                .toList();
        List<NgoPaymentDetailsResponse> payments = visibleNgoById.isEmpty()
                ? List.of()
                : paymentDetailsRepository.findByNgoIdIn(visibleNgoById.keySet()).stream()
                        .map(p -> profileMapper.toPaymentResponse(p, true))
                        .toList();

        List<AuditLogResponse> myAudits = auditLogRepository
                .findScopedLogsRecent(currentUser.id(), me.getId().toString(), PageRequest.of(0, 100))
                .stream()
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

        List<DonationRequest> myNgoRequests = requestRepository.findByNgoIdWithDetails(me.getId());
        Set<UUID> myRequestedDonationIds = new LinkedHashSet<>();
        myNgoRequests.forEach(r -> myRequestedDonationIds.add(r.getDonation().getId()));

        List<Donation> visibleDonations;
        if (!isVerifiedAndActive && myRequestedDonationIds.isEmpty()) {
            visibleDonations = List.of();
        } else {
            Map<UUID, Donation> byId = new LinkedHashMap<>();
            if (isVerifiedAndActive) {
                for (Donation d : donationRepository.findEligibleOpenDonationsWithDetails(
                        me.getId(), VerificationStatus.VERIFIED, AccountStatus.ACTIVE)) {
                    if (myRequestedDonationIds.contains(d.getId()) || donationMapper.isNgoEligibleForFoodDonation(d, me)) {
                        byId.put(d.getId(), d);
                    }
                }
            }
            Set<UUID> missingDonationIds = new LinkedHashSet<>();
            for (UUID reqDonationId : myRequestedDonationIds) {
                if (!byId.containsKey(reqDonationId)) {
                    missingDonationIds.add(reqDonationId);
                }
            }
            if (!missingDonationIds.isEmpty()) {
                donationRepository.findByIdInWithDetails(missingDonationIds).forEach(d -> byId.put(d.getId(), d));
            }
            visibleDonations = new ArrayList<>(byId.values());
        }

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

        Map<UUID, ProviderProfile> visibleProviderById = new LinkedHashMap<>();
        visibleDonations.forEach(d -> visibleProviderById.put(d.getProvider().getId(), d.getProvider()));
        List<MoneyDonation> myMoney = moneyRepository.findByNgoIdWithDetails(me.getId());
        Set<UUID> missingProviderIds = new LinkedHashSet<>();
        myMoney.forEach(m -> {
            UUID pid = m.getDonorProvider().getId();
            if (!visibleProviderById.containsKey(pid)) {
                missingProviderIds.add(pid);
            }
        });
        if (!missingProviderIds.isEmpty()) {
            providerRepository.findByIdInWithDetails(missingProviderIds)
                    .forEach(p -> visibleProviderById.put(p.getId(), p));
        }

        List<ProviderProfileResponse> providers = visibleProviderById.values().stream()
                .map(p -> profileMapper.toProviderResponse(p, null)) // Never expose event private details to NGOs
                .toList();

        List<RequirementResponse> requirements = requirementRepository.findByNgoIdWithNgoOrderByCreatedAtDesc(me.getId())
                .stream().map(donationMapper::toRequirementResponse).toList();

        List<Delivery> myDeliveries = myNgoRequests.isEmpty()
                ? List.of()
                : deliveryRepository.findByNgoIdWithDetails(me.getId());
        Map<UUID, Delivery> latestDeliveryByReqId = buildLatestDeliveryMap(myDeliveries);

        List<DonationRequestResponse> requests = myNgoRequests.stream()
                .map(r -> donationMapper.toRequestResponse(r, latestDeliveryByReqId.get(r.getId())))
                .toList();

        List<DeliveryResponse> deliveries = myDeliveries.stream()
                .map(donationMapper::toDeliveryResponse)
                .toList();
        List<DistributionRecordResponse> distributions = myNgoRequests.isEmpty()
                ? List.of()
                : distributionRepository.findByNgoIdWithDetails(me.getId()).stream()
                        .map(donationMapper::toDistributionResponse)
                        .toList();
        List<MoneyDonationResponse> money = myMoney.stream()
                .map(donationMapper::toMoneyDonationResponse)
                .toList();

        List<AuditLogResponse> myAudits = auditLogRepository
                .findScopedLogsRecent(currentUser.id(), me.getId().toString(), PageRequest.of(0, 100))
                .stream()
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
