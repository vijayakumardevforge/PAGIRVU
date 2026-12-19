package com.pagirvu.service;

import com.pagirvu.dto.request.CreateGoodsDonationRequest;
import com.pagirvu.dto.request.UpdateGoodsDonationRequest;
import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.DonationRepository;
import com.pagirvu.repository.NgoProfileRepository;
import com.pagirvu.util.IstClock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.UUID;

@Service
public class GoodsDonationService {

    private final DonationRepository donationRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final ProviderService providerService;
    private final DistrictService districtService;
    private final AuditLogService auditLogService;
    private final DonationMapper donationMapper;

    public GoodsDonationService(
            DonationRepository donationRepository,
            NgoProfileRepository ngoProfileRepository,
            ProviderService providerService,
            DistrictService districtService,
            AuditLogService auditLogService,
            DonationMapper donationMapper
    ) {
        this.donationRepository = donationRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.providerService = providerService;
        this.districtService = districtService;
        this.auditLogService = auditLogService;
        this.donationMapper = donationMapper;
    }

    @Transactional
    public DonationResponse createGoodsDonation(UUID providerUserId, CreateGoodsDonationRequest request) {
        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Provider / Donor account must be verified by an Admin and active before publishing goods donations.");
        }
        if (!provider.isOffersGoods()) {
            throw new BadRequestException("Your provider profile is configured without Goods donation capability.");
        }
        if (request.availabilityDate().isBefore(IstClock.today())) {
            throw new BadRequestException("Goods availability date cannot be in the past.");
        }

        District district = districtService.resolveDistrict(request.districtId(), request.districtName());

        NgoProfile targetNgo = null;
        if (request.targetNgoId() != null) {
            targetNgo = ngoProfileRepository.findById(request.targetNgoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Target NGO not found: " + request.targetNgoId()));
            if (targetNgo.getVerificationStatus() != VerificationStatus.VERIFIED
                    || targetNgo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
                throw new BadRequestException("Directed target NGO must be verified and active.");
            }
        }

        // Goods donations use district-based coordination ONLY — never store or calculate distance coordinates.
        Donation donation = new Donation();
        donation.setProvider(provider);
        donation.setTargetNgo(targetNgo);
        donation.setDonationType(DonationType.GOODS);
        donation.setTitle(request.title().trim());
        donation.setDescription(request.description().trim());
        donation.setDistrict(district);
        donation.setPickupAddress(request.pickupAddress().trim());
        donation.setLatitude(null);
        donation.setLongitude(null);
        donation.setDonationStatus(DonationStatus.AVAILABLE);
        donation.setAvailableUntil(request.availableUntil());

        GoodsDonationDetails details = new GoodsDonationDetails();
        details.setDonation(donation);
        details.setCategory(request.category());
        details.setItemCondition(request.itemCondition());
        details.setTotalQuantity(request.totalQuantity());
        details.setRemainingQuantity(request.totalQuantity());
        details.setQuantityUnit(request.quantityUnit());
        details.setAvailabilityDate(request.availabilityDate());

        donation.setGoodsDetails(details);
        Donation saved = donationRepository.save(donation);

        auditLogService.logAction(provider.getUser(), "GOODS_DONATION_CREATED", "DONATION",
                saved.getId().toString(),
                "Published goods donation (" + request.totalQuantity() + " " + request.quantityUnit().name() + ") in " + district.getDistrictName());

        return donationMapper.toDonationResponse(saved, null);
    }

    @Transactional
    public DonationResponse updateGoodsDonation(UUID providerUserId, UUID donationId, UpdateGoodsDonationRequest request) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to modify another provider's donation.");
        }
        if (donation.getDonationType() != DonationType.GOODS || donation.getGoodsDetails() == null) {
            throw new BadRequestException("This endpoint only updates GOODS donations.");
        }
        if (donation.getDonationStatus() == DonationStatus.COMPLETED
                || donation.getDonationStatus() == DonationStatus.DELIVERED
                || donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED) {
            throw new BadRequestException("Cannot modify a goods donation that is " + donation.getDonationStatus().name());
        }

        GoodsDonationDetails details = donation.getGoodsDetails();
        if (StringUtils.hasText(request.title())) {
            donation.setTitle(request.title().trim());
        }
        if (StringUtils.hasText(request.description())) {
            donation.setDescription(request.description().trim());
        }
        if (request.districtId() != null || StringUtils.hasText(request.districtName())) {
            donation.setDistrict(districtService.resolveDistrict(request.districtId(), request.districtName()));
        }
        if (StringUtils.hasText(request.pickupAddress())) {
            donation.setPickupAddress(request.pickupAddress().trim());
        }
        if (request.category() != null) {
            details.setCategory(request.category());
        }
        if (request.itemCondition() != null) {
            details.setItemCondition(request.itemCondition());
        }
        if (request.quantityUnit() != null) {
            details.setQuantityUnit(request.quantityUnit());
        }
        if (request.availabilityDate() != null) {
            if (request.availabilityDate().isBefore(IstClock.today())) {
                throw new BadRequestException("Goods availability date cannot be in the past.");
            }
            details.setAvailabilityDate(request.availabilityDate());
        }
        if (request.availableUntil() != null) {
            if (!request.availableUntil().isAfter(IstClock.now())) {
                throw new BadRequestException("Available-until date and time must be in the future.");
            }
            donation.setAvailableUntil(request.availableUntil());
        }
        if (request.totalQuantity() != null) {
            int allocated = details.getTotalQuantity() - details.getRemainingQuantity();
            if (request.totalQuantity() < allocated) {
                throw new BadRequestException("Updated quantity cannot be less than already allocated quantity (" + allocated + ").");
            }
            int nextRemaining = request.totalQuantity() - allocated;
            details.setTotalQuantity(request.totalQuantity());
            details.setRemainingQuantity(nextRemaining);
            if (nextRemaining > 0 && donation.getDonationStatus() == DonationStatus.ACCEPTED) {
                donation.setDonationStatus(DonationStatus.AVAILABLE);
            }
        }

        Donation saved = donationRepository.save(donation);
        auditLogService.logAction(donation.getProvider().getUser(), "GOODS_DONATION_UPDATED", "DONATION",
                saved.getId().toString(), "Updated goods donation details.");
        return donationMapper.toDonationResponse(saved, null);
    }

    @Transactional
    public DonationResponse closeDonation(UUID providerUserId, UUID donationId) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));
        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to close another provider's donation.");
        }
        donation.setDonationStatus(DonationStatus.CANCELLED);
        Donation saved = donationRepository.save(donation);
        auditLogService.logAction(donation.getProvider().getUser(), "DONATION_CLOSED", "DONATION",
                saved.getId().toString(), "Provider closed donation listing.");
        return donationMapper.toDonationResponse(saved, null);
    }
}
