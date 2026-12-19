package com.pagirvu.service;

import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.entity.District;
import com.pagirvu.entity.Donation;
import com.pagirvu.entity.NgoProfile;
import com.pagirvu.entity.ProviderProfile;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.DonationRepository;
import com.pagirvu.repository.DonationRequestRepository;
import com.pagirvu.security.AuthenticatedUser;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DonationQueryService {

    private final DonationRepository donationRepository;
    private final DonationRequestRepository donationRequestRepository;
    private final ProviderService providerService;
    private final NgoService ngoService;
    private final DistrictService districtService;
    private final DonationMapper donationMapper;

    public DonationQueryService(
            DonationRepository donationRepository,
            DonationRequestRepository donationRequestRepository,
            ProviderService providerService,
            NgoService ngoService,
            DistrictService districtService,
            DonationMapper donationMapper
    ) {
        this.donationRepository = donationRepository;
        this.donationRequestRepository = donationRequestRepository;
        this.providerService = providerService;
        this.ngoService = ngoService;
        this.districtService = districtService;
        this.donationMapper = donationMapper;
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationResponse> browseDonations(
            DonationType donationType,
            UUID districtId,
            String districtName,
            DonationStatus donationStatus,
            AuthenticatedUser viewer,
            Pageable pageable
    ) {
        UUID resolvedDistrictId = (districtId != null || StringUtils.hasText(districtName))
                ? districtService.resolveDistrict(districtId, districtName).getId()
                : null;

        NgoProfile viewerNgo = viewer.getRole() == UserRole.NGO
                ? ngoService.getNgoEntityByUserId(viewer.getId())
                : null;
        if (viewerNgo != null && (viewerNgo.getVerificationStatus() != VerificationStatus.VERIFIED
                || viewerNgo.getUser().getAccountStatus() != AccountStatus.ACTIVE)) {
            return PagedResponse.of(new PageImpl<>(List.of(), pageable, 0));
        }

        ProviderProfile viewerProvider = viewer.getRole() == UserRole.PROVIDER
                ? providerService.getProviderEntityByUserId(viewer.getId())
                : null;

        Specification<Donation> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (donationType != null) {
                predicates.add(cb.equal(root.get("donationType"), donationType));
            }
            if (resolvedDistrictId != null) {
                predicates.add(cb.equal(root.get("district").get("id"), resolvedDistrictId));
            }
            if (donationStatus != null) {
                predicates.add(cb.equal(root.get("donationStatus"), donationStatus));
            }
            if (viewerProvider != null) {
                predicates.add(cb.equal(root.get("provider").get("id"), viewerProvider.getId()));
            }
            if (viewerNgo != null) {
                Predicate openToAll = cb.isNull(root.get("targetNgo"));
                Predicate directedToMe = cb.equal(root.get("targetNgo").get("id"), viewerNgo.getId());
                predicates.add(cb.or(openToAll, directedToMe));
                predicates.add(cb.equal(root.get("provider").get("verificationStatus"), VerificationStatus.VERIFIED));
                predicates.add(cb.equal(root.get("provider").get("user").get("accountStatus"), AccountStatus.ACTIVE));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Donation> content;
        long totalElements;
        if (viewerNgo != null) {
            UUID ngoDistrictId = viewerNgo.getDistrict().getId();
            List<Donation> eligible = donationRepository.findAll(spec).stream()
                    .filter(d -> donationMapper.isNgoEligibleForFoodDonation(d, viewerNgo))
                    .sorted(Comparator
                            .comparing((Donation d) -> !d.getDistrict().getId().equals(ngoDistrictId))
                            .thenComparing(Donation::getCreatedAt, Comparator.reverseOrder()))
                    .toList();
            totalElements = eligible.size();
            int fromIndex = (int) Math.min(pageable.getOffset(), totalElements);
            int toIndex = (int) Math.min(fromIndex + pageable.getPageSize(), totalElements);
            content = eligible.subList(fromIndex, toIndex);
        } else {
            Page<Donation> page = donationRepository.findAll(spec, pageable);
            content = new ArrayList<>(page.getContent());
            totalElements = page.getTotalElements();
        }

        Map<UUID, Integer> activeRequestCounts = donationRequestRepository.countActivePendingByDonationIds(
                content.stream().map(Donation::getId).toList());
        List<DonationResponse> mapped = content.stream()
                .map(d -> donationMapper.toDonationResponse(
                        d,
                        d.getDonationType() == DonationType.FOOD ? viewerNgo : null,
                        activeRequestCounts.getOrDefault(d.getId(), 0)))
                .toList();

        return PagedResponse.of(new PageImpl<>(mapped, pageable, totalElements));
    }

    @Transactional(readOnly = true)
    public DonationResponse getDonationById(UUID donationId, AuthenticatedUser viewer) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        NgoProfile viewerNgo = null;
        if (viewer.getRole() == UserRole.NGO) {
            viewerNgo = ngoService.getNgoEntityByUserId(viewer.getId());
            if (viewerNgo.getVerificationStatus() != VerificationStatus.VERIFIED
                    || viewerNgo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
                throw new ForbiddenActionException(
                        "Your Trust / NGO account must be verified by an Admin and active before viewing available donations.");
            }
            boolean alreadyRequested = donationRequestRepository.existsByDonationIdAndNgoIdAndRequestStatusIn(
                    donation.getId(),
                    viewerNgo.getId(),
                    List.of(
                            com.pagirvu.enums.RequestStatus.PENDING,
                            com.pagirvu.enums.RequestStatus.REVISION_PROPOSED,
                            com.pagirvu.enums.RequestStatus.ACCEPTED,
                            com.pagirvu.enums.RequestStatus.COMPLETED
                    )
            );
            if (!alreadyRequested
                    && (donation.getProvider().getVerificationStatus() != VerificationStatus.VERIFIED
                    || donation.getProvider().getUser().getAccountStatus() != AccountStatus.ACTIVE)) {
                throw new ForbiddenActionException(
                        "This donation is currently unavailable because the provider profile is pending review or inactive.");
            }
            if (donation.getTargetNgo() != null && !donation.getTargetNgo().getId().equals(viewerNgo.getId())) {
                throw new ForbiddenActionException("This donation is directed to another NGO.");
            }
            if (!donationMapper.isNgoEligibleForFoodDonation(donation, viewerNgo)) {
                throw new ForbiddenActionException(
                        "This food donation is restricted to the donor's district or exceeds their maximum transport distance.");
            }
        } else if (viewer.getRole() == UserRole.PROVIDER) {
            if (!donation.getProvider().getUser().getId().equals(viewer.getId())) {
                throw new ForbiddenActionException("Providers can only view their own donations.");
            }
        }

        NgoProfile distanceTarget = donation.getDonationType() == DonationType.FOOD
                ? (viewerNgo != null ? viewerNgo : donation.getTargetNgo())
                : null;
        int activeCount = (int) donationRequestRepository.countByDonationIdAndRequestStatusIn(
                donation.getId(), DonationRequestRepository.ACTIVE_PENDING_STATUSES);
        return donationMapper.toDonationResponse(donation, distanceTarget, activeCount);
    }

    @Transactional(readOnly = true)
    public PagedResponse<DonationResponse> getMyDonations(UUID providerUserId, DonationType type, Pageable pageable) {
        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        Page<Donation> page = type != null
                ? donationRepository.findByProviderIdAndDonationTypeOrderByCreatedAtDesc(provider.getId(), type, pageable)
                : donationRepository.findByProviderIdOrderByCreatedAtDesc(provider.getId(), pageable);
        Map<UUID, Integer> activeRequestCounts = donationRequestRepository.countActivePendingByDonationIds(
                page.getContent().stream().map(Donation::getId).toList());

        return PagedResponse.fromPage(page,
                d -> donationMapper.toDonationResponse(
                        d,
                        d.getDonationType() == DonationType.FOOD ? d.getTargetNgo() : null,
                        activeRequestCounts.getOrDefault(d.getId(), 0)));
    }
}
