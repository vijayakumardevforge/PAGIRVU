package com.pagirvu.service;

import com.pagirvu.dto.request.ReviewNgoVerificationRequest;
import com.pagirvu.dto.request.ReviewVerificationRequest;
import com.pagirvu.dto.request.UpdateAccountStatusRequest;
import com.pagirvu.dto.response.*;
import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.mapper.UserMapper;
import com.pagirvu.repository.*;
import com.pagirvu.util.IstClock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerRepository;
    private final EventProviderDetailsRepository eventDetailsRepository;
    private final NgoProfileRepository ngoRepository;
    private final VerificationDocumentRepository documentRepository;
    private final DonationRepository donationRepository;
    private final DonationRequestRepository requestRepository;
    private final DeliveryRepository deliveryRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditLogService auditLogService;
    private final UserMapper userMapper;
    private final ProfileMapper profileMapper;
    private final DonationMapper donationMapper;

    public AdminService(
            UserRepository userRepository,
            ProviderProfileRepository providerRepository,
            EventProviderDetailsRepository eventDetailsRepository,
            NgoProfileRepository ngoRepository,
            VerificationDocumentRepository documentRepository,
            DonationRepository donationRepository,
            DonationRequestRepository requestRepository,
            DeliveryRepository deliveryRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuditLogService auditLogService,
            UserMapper userMapper,
            ProfileMapper profileMapper,
            DonationMapper donationMapper
    ) {
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.eventDetailsRepository = eventDetailsRepository;
        this.ngoRepository = ngoRepository;
        this.documentRepository = documentRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.deliveryRepository = deliveryRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditLogService = auditLogService;
        this.userMapper = userMapper;
        this.profileMapper = profileMapper;
        this.donationMapper = donationMapper;
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummaryResponse> listUsers(UserRole role, AccountStatus status, Pageable pageable) {
        Page<User> page;
        if (role != null && status != null) {
            page = userRepository.findByRoleAndAccountStatus(role, status, pageable);
        } else if (role != null) {
            page = userRepository.findByRole(role, pageable);
        } else if (status != null) {
            page = userRepository.findByAccountStatus(status, pageable);
        } else {
            page = userRepository.findAll(pageable);
        }
        return PagedResponse.fromPage(page, userMapper::toSummary);
    }

    @Transactional
    public UserSummaryResponse updateUserAccountStatus(UUID targetUserId, UUID adminUserId, UpdateAccountStatusRequest req) {
        if (targetUserId.equals(adminUserId) && req.accountStatus() != AccountStatus.ACTIVE) {
            throw new BadRequestException("Administrators cannot suspend or deactivate their own active account.");
        }
        User admin = userRepository.getReferenceById(adminUserId);
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));

        if (target.getRole() == UserRole.MANAGER_OWNER || target.getRole() == UserRole.ADMIN) {
            throw new ForbiddenActionException(
                    "Administrators cannot modify Manager / Owner or Admin account statuses.");
        }

        target.setAccountStatus(req.accountStatus());
        User saved = userRepository.save(target);

        if (req.accountStatus() != AccountStatus.ACTIVE) {
            refreshTokenRepository.revokeAllByUserId(targetUserId);
        }

        auditLogService.logAction(admin, "USER_ACCOUNT_STATUS_CHANGED", "USER",
                saved.getId().toString(),
                "Updated user account status to " + req.accountStatus().name()
                        + (StringUtils.hasText(req.reason()) ? ". Reason: " + req.reason().trim() : ""));

        return userMapper.toSummary(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdminVerificationItemResponse> listProviderVerifications(
            VerificationStatus status, Pageable pageable
    ) {
        Page<ProviderProfile> page = status != null
                ? providerRepository.findByVerificationStatus(status, pageable)
                : providerRepository.findAll(pageable);

        List<UUID> providerIds = page.getContent().stream().map(ProviderProfile::getId).toList();
        Map<UUID, EventProviderDetails> eventByProviderId = providerIds.isEmpty()
                ? Map.of()
                : eventDetailsRepository.findByProviderIdIn(providerIds).stream()
                        .collect(Collectors.toMap(ev -> ev.getProvider().getId(), Function.identity(), (a, b) -> a));
        Map<UUID, List<VerificationDocument>> docsByProviderId = providerIds.isEmpty()
                ? Map.of()
                : documentRepository.findByProviderIdInOrderByUploadedAtDesc(providerIds).stream()
                        .collect(Collectors.groupingBy(doc -> doc.getProvider().getId()));

        return PagedResponse.fromPage(page, provider -> profileMapper.toAdminVerificationItem(
                provider,
                eventByProviderId.get(provider.getId()),
                docsByProviderId.getOrDefault(provider.getId(), List.of())
        ));
    }

    @Transactional
    public AdminVerificationItemResponse markProviderUnderReview(UUID providerId, UUID adminUserId) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        ProviderProfile provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found: " + providerId));

        provider.setVerificationStatus(VerificationStatus.UNDER_REVIEW);
        provider.setReviewedBy(admin);
        provider.setReviewedAt(IstClock.now());
        ProviderProfile saved = providerRepository.save(provider);

        List<VerificationDocument> docs = documentRepository.findByProviderIdOrderByUploadedAtDesc(saved.getId());
        for (VerificationDocument doc : docs) {
            if (doc.getVerificationStatus() == VerificationStatus.PENDING) {
                doc.setVerificationStatus(VerificationStatus.UNDER_REVIEW);
                doc.setReviewedBy(admin);
                documentRepository.save(doc);
            }
        }

        auditLogService.logAction(admin, "PROVIDER_VERIFICATION_UNDER_REVIEW", "PROVIDER_PROFILE",
                saved.getId().toString(), "Marked provider verification UNDER_REVIEW.");

        EventProviderDetails ev = eventDetailsRepository.findByProviderId(saved.getId()).orElse(null);
        return profileMapper.toAdminVerificationItem(saved, ev, docs);
    }

    @Transactional
    public AdminVerificationItemResponse approveProviderVerification(
            UUID providerId, UUID adminUserId, ReviewVerificationRequest req
    ) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        ProviderProfile provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found: " + providerId));

        List<VerificationDocument> docs = documentRepository.findByProviderIdOrderByUploadedAtDesc(provider.getId());
        boolean hasActiveDocument = docs.stream().anyMatch(doc ->
                doc.getVerificationStatus() != VerificationStatus.REJECTED
                        && doc.getVerificationStatus() != VerificationStatus.SUPERSEDED);
        if (!hasActiveDocument) {
            throw new BadRequestException(
                    "Cannot approve provider verification without at least one uploaded supporting document.");
        }

        OffsetDateTime now = IstClock.now();
        provider.setVerificationStatus(VerificationStatus.VERIFIED);
        provider.setRejectionReason(null);
        provider.setReviewedBy(admin);
        provider.setReviewedAt(now);
        ProviderProfile saved = providerRepository.save(provider);

        for (VerificationDocument doc : docs) {
            if (doc.getVerificationStatus() == VerificationStatus.PENDING
                    || doc.getVerificationStatus() == VerificationStatus.UNDER_REVIEW) {
                doc.setVerificationStatus(VerificationStatus.VERIFIED);
                doc.setRejectionReason(null);
                doc.setReviewedBy(admin);
                doc.setReviewedAt(now);
                documentRepository.save(doc);
            }
        }

        auditLogService.logAction(admin, "PROVIDER_VERIFICATION_APPROVED", "PROVIDER_PROFILE",
                saved.getId().toString(), "Approved provider verification.");

        EventProviderDetails ev = eventDetailsRepository.findByProviderId(saved.getId()).orElse(null);
        return profileMapper.toAdminVerificationItem(saved, ev, docs);
    }

    @Transactional
    public AdminVerificationItemResponse rejectProviderVerification(
            UUID providerId, UUID adminUserId, ReviewVerificationRequest req
    ) {
        if (req == null || !StringUtils.hasText(req.reason())) {
            throw new BadRequestException("A rejection reason is required when rejecting provider verification.");
        }

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        ProviderProfile provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found: " + providerId));

        String reason = req.reason().trim();
        OffsetDateTime now = IstClock.now();
        provider.setVerificationStatus(VerificationStatus.REJECTED);
        provider.setRejectionReason(reason);
        provider.setReviewedBy(admin);
        provider.setReviewedAt(now);
        ProviderProfile saved = providerRepository.save(provider);

        List<VerificationDocument> docs = documentRepository.findByProviderIdOrderByUploadedAtDesc(saved.getId());
        for (VerificationDocument doc : docs) {
            if (doc.getVerificationStatus() == VerificationStatus.PENDING
                    || doc.getVerificationStatus() == VerificationStatus.UNDER_REVIEW) {
                doc.setVerificationStatus(VerificationStatus.REJECTED);
                doc.setRejectionReason(reason);
                doc.setReviewedBy(admin);
                doc.setReviewedAt(now);
                documentRepository.save(doc);
            }
        }

        auditLogService.logAction(admin, "PROVIDER_VERIFICATION_REJECTED", "PROVIDER_PROFILE",
                saved.getId().toString(), "Rejected provider verification. Reason: " + reason);

        EventProviderDetails ev = eventDetailsRepository.findByProviderId(saved.getId()).orElse(null);
        return profileMapper.toAdminVerificationItem(saved, ev, docs);
    }

    @Transactional
    public NgoProfileResponse reviewNgoVerification(UUID ngoId, UUID adminUserId, ReviewNgoVerificationRequest req) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        NgoProfile ngo = ngoRepository.findById(ngoId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found: " + ngoId));

        if (req.verificationStatus() == VerificationStatus.SUPERSEDED) {
            throw new BadRequestException("NGO verification status cannot be set to SUPERSEDED.");
        }
        if (req.verificationStatus() == VerificationStatus.REJECTED && !StringUtils.hasText(req.rejectionReason())) {
            throw new BadRequestException("A rejection reason is required when rejecting an NGO verification.");
        }

        List<VerificationDocument> ngoDocs = documentRepository.findByNgoIdOrderByUploadedAtDesc(ngo.getId());
        if (req.verificationStatus() == VerificationStatus.VERIFIED) {
            boolean hasActiveDocument = ngoDocs.stream().anyMatch(doc ->
                    doc.getVerificationStatus() != VerificationStatus.REJECTED
                            && doc.getVerificationStatus() != VerificationStatus.SUPERSEDED);
            if (!hasActiveDocument) {
                throw new BadRequestException(
                        "Cannot approve NGO verification without at least one uploaded supporting document.");
            }
        }

        OffsetDateTime now = IstClock.now();
        ngo.setVerificationStatus(req.verificationStatus());
        ngo.setRejectionReason(req.verificationStatus() == VerificationStatus.REJECTED
                ? req.rejectionReason().trim() : null);
        if (req.verificationStatus() == VerificationStatus.VERIFIED || req.verificationStatus() == VerificationStatus.REJECTED) {
            ngo.setReviewedAt(now);
        }
        NgoProfile saved = ngoRepository.save(ngo);

        for (VerificationDocument doc : ngoDocs) {
            if (doc.getVerificationStatus() == VerificationStatus.PENDING
                    || doc.getVerificationStatus() == VerificationStatus.UNDER_REVIEW) {
                doc.setVerificationStatus(req.verificationStatus());
                doc.setRejectionReason(saved.getRejectionReason());
                doc.setReviewedBy(admin);
                doc.setReviewedAt(now);
                documentRepository.save(doc);
            }
        }

        auditLogService.logAction(admin, "NGO_VERIFICATION_REVIEWED", "NGO_PROFILE",
                saved.getId().toString(), "Updated NGO verification status to " + req.verificationStatus().name());

        return profileMapper.toNgoResponse(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationResponse> listAllDonations(DonationType type, Pageable pageable) {
        Page<Donation> page = type != null
                ? donationRepository.findAll((root, q, cb) -> cb.equal(root.get("donationType"), type), pageable)
                : donationRepository.findAll(pageable);
        return PagedResponse.fromPage(page, d -> donationMapper.toDonationResponse(d, d.getTargetNgo()));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationRequestResponse> listAllRequests(Pageable pageable) {
        Page<DonationRequest> page = requestRepository.findAll(pageable);
        List<UUID> reqIds = page.getContent().stream().map(DonationRequest::getId).toList();
        Map<UUID, Delivery> latestByReqId = new HashMap<>();
        if (!reqIds.isEmpty()) {
            for (Delivery d : deliveryRepository.findByDonationRequestIdInOrderByUpdatedAtDesc(reqIds)) {
                latestByReqId.putIfAbsent(d.getDonationRequest().getId(), d);
            }
        }
        return PagedResponse.fromPage(page, req ->
                donationMapper.toRequestResponse(req, latestByReqId.get(req.getId())));
    }

    @Transactional(readOnly = true)
    public PagedResponse<DeliveryResponse> listAllDeliveries(Pageable pageable) {
        return PagedResponse.fromPage(deliveryRepository.findAll(pageable), donationMapper::toDeliveryResponse);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProviderProfileResponse> listAllProviders(VerificationStatus status, Pageable pageable) {
        Page<ProviderProfile> page = status != null
                ? providerRepository.findByVerificationStatus(status, pageable)
                : providerRepository.findAll(pageable);
        List<UUID> providerIds = page.getContent().stream().map(ProviderProfile::getId).toList();
        Map<UUID, EventProviderDetails> eventByProviderId = providerIds.isEmpty()
                ? Map.of()
                : eventDetailsRepository.findByProviderIdIn(providerIds).stream()
                        .collect(Collectors.toMap(ev -> ev.getProvider().getId(), Function.identity(), (a, b) -> a));
        return PagedResponse.fromPage(page, p ->
                profileMapper.toProviderResponse(p, eventByProviderId.get(p.getId())));
    }
}
