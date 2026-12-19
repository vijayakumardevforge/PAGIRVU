package com.pagirvu.service;

import com.pagirvu.dto.request.CreateFoodDonationRequest;
import com.pagirvu.dto.request.UpdateFoodDonationRequest;
import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.ServingMethod;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.DonationRepository;
import com.pagirvu.repository.NgoProfileRepository;
import com.pagirvu.util.CoordinateUtils;
import com.pagirvu.util.IstClock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

@Service
public class FoodDonationService {

    private static final Set<String> ALLOWED_FOOD_UNITS = Set.of("SERVINGS", "MEAL_PORTIONS", "PORTIONS");

    private final DonationRepository donationRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final ProviderService providerService;
    private final DistrictService districtService;
    private final AuditLogService auditLogService;
    private final DonationMapper donationMapper;

    public FoodDonationService(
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
    public DonationResponse createFoodDonation(UUID providerUserId, CreateFoodDonationRequest request) {
        ProviderProfile provider = providerService.getProviderEntityByUserId(providerUserId);
        if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenActionException(
                    "Your Provider / Donor account must be verified by an Admin and active before publishing food donations.");
        }
        if (!provider.isOffersFood()) {
            throw new BadRequestException("Your provider profile is configured as non-food and cannot publish food donations.");
        }

        validateFoodUnitNotKgOrLiters(request.quantityUnit());
        validateUnservedConfirmed(request.unservedHumanConsumableConfirmed());
        validateServingMethod(request.servingMethod(), request.otherServingDescription());
        validateFoodDates(request.preparationDatetime(), request.bestBeforeDatetime(), request.availableUntil());
        CoordinateUtils.validatePair(request.latitude(), request.longitude());
        boolean allowCrossDistrict = Boolean.TRUE.equals(request.allowCrossDistrict());
        Integer maxTransportDistanceKm = allowCrossDistrict ? request.maxTransportDistanceKm() : null;
        validateTransportRadius(allowCrossDistrict, maxTransportDistanceKm);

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

        Donation donation = new Donation();
        donation.setProvider(provider);
        donation.setTargetNgo(targetNgo);
        donation.setDonationType(DonationType.FOOD);
        donation.setTitle(request.title().trim());
        donation.setDescription(request.description().trim());
        donation.setDistrict(district);
        donation.setPickupAddress(request.pickupAddress().trim());
        donation.setLatitude(request.latitude());
        donation.setLongitude(request.longitude());
        donation.setDonationStatus(DonationStatus.AVAILABLE);
        donation.setAvailableUntil(request.availableUntil() != null ? request.availableUntil() : request.bestBeforeDatetime());

        FoodDonationDetails details = new FoodDonationDetails();
        details.setDonation(donation);
        details.setFoodType(request.foodType());
        details.setMealCategory(request.mealCategory());
        details.setPreparationPackagingDescription(request.preparationPackagingDescription().trim());
        details.setServingMethod(request.servingMethod());
        details.setOtherServingDescription(StringUtils.hasText(request.otherServingDescription())
                ? request.otherServingDescription().trim() : null);
        details.setServingsCount(request.servingsCount());
        details.setRemainingServings(request.servingsCount());
        details.setPreparationDatetime(request.preparationDatetime());
        details.setBestBeforeDatetime(request.bestBeforeDatetime());
        details.setStorageInstructions(StringUtils.hasText(request.storageInstructions())
                ? request.storageInstructions().trim() : null);
        details.setFoodSafetyInformation(StringUtils.hasText(request.foodSafetyInformation())
                ? request.foodSafetyInformation().trim() : null);
        details.setUnservedHumanConsumableConfirmed(true);
        details.setAllowCrossDistrict(allowCrossDistrict);
        details.setMaxTransportDistanceKm(maxTransportDistanceKm);

        donation.setFoodDetails(details);
        Donation saved = donationRepository.save(donation);

        auditLogService.logAction(provider.getUser(), "FOOD_DONATION_CREATED", "DONATION",
                saved.getId().toString(),
                "Published food donation (" + request.servingsCount() + " servings) in " + district.getDistrictName());

        return donationMapper.toDonationResponse(saved, targetNgo);
    }

    @Transactional
    public DonationResponse updateFoodDonation(UUID providerUserId, UUID donationId, UpdateFoodDonationRequest request) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        if (!donation.getProvider().getUser().getId().equals(providerUserId)) {
            throw new ForbiddenActionException("You are not authorised to modify another provider's donation.");
        }
        if (donation.getDonationType() != DonationType.FOOD || donation.getFoodDetails() == null) {
            throw new BadRequestException("This endpoint only updates FOOD donations.");
        }
        if (donation.getDonationStatus() == DonationStatus.COMPLETED
                || donation.getDonationStatus() == DonationStatus.DELIVERED
                || donation.getDonationStatus() == DonationStatus.CANCELLED
                || donation.getDonationStatus() == DonationStatus.EXPIRED) {
            throw new BadRequestException("Cannot modify a food donation that is " + donation.getDonationStatus().name());
        }

        FoodDonationDetails details = donation.getFoodDetails();
        validateFoodUnitNotKgOrLiters(request.quantityUnit());

        if (request.unservedHumanConsumableConfirmed() != null && !request.unservedHumanConsumableConfirmed()) {
            throw new BadRequestException("Only unserved food suitable for human consumption can remain active.");
        }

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
        Double[] resolvedCoords = CoordinateUtils.resolveUpdatedPair(
                donation.getLatitude(),
                donation.getLongitude(),
                request.latitude(),
                request.longitude(),
                request.clearCoordinates()
        );
        donation.setLatitude(resolvedCoords[0]);
        donation.setLongitude(resolvedCoords[1]);

        if (request.foodType() != null) {
            details.setFoodType(request.foodType());
        }
        if (request.mealCategory() != null) {
            details.setMealCategory(request.mealCategory());
        }
        if (StringUtils.hasText(request.preparationPackagingDescription())) {
            details.setPreparationPackagingDescription(request.preparationPackagingDescription().trim());
        }

        ServingMethod effectiveMethod = request.servingMethod() != null ? request.servingMethod() : details.getServingMethod();
        String effectiveOther = request.otherServingDescription() != null
                ? request.otherServingDescription()
                : details.getOtherServingDescription();
        validateServingMethod(effectiveMethod, effectiveOther);
        details.setServingMethod(effectiveMethod);
        details.setOtherServingDescription(StringUtils.hasText(effectiveOther) ? effectiveOther.trim() : null);

        if (request.servingsCount() != null) {
            int allocated = details.getServingsCount() - details.getRemainingServings();
            if (request.servingsCount() < allocated) {
                throw new BadRequestException("Updated servings count (" + request.servingsCount()
                        + ") cannot be less than already allocated servings (" + allocated + ").");
            }
            int nextRemaining = request.servingsCount() - allocated;
            details.setServingsCount(request.servingsCount());
            details.setRemainingServings(nextRemaining);
            if (nextRemaining > 0 && donation.getDonationStatus() == DonationStatus.ACCEPTED) {
                donation.setDonationStatus(DonationStatus.AVAILABLE);
            }
        }

        OffsetDateTime prepTime = request.preparationDatetime() != null
                ? request.preparationDatetime() : details.getPreparationDatetime();
        OffsetDateTime bestBefore = request.bestBeforeDatetime() != null
                ? request.bestBeforeDatetime() : details.getBestBeforeDatetime();
        validateFoodDates(prepTime, bestBefore, request.availableUntil());
        details.setPreparationDatetime(prepTime);
        details.setBestBeforeDatetime(bestBefore);

        if (request.availableUntil() != null) {
            donation.setAvailableUntil(request.availableUntil());
        }
        if (request.storageInstructions() != null) {
            details.setStorageInstructions(request.storageInstructions().trim());
        }
        if (request.foodSafetyInformation() != null) {
            details.setFoodSafetyInformation(request.foodSafetyInformation().trim());
        }

        boolean nextAllowCross = request.allowCrossDistrict() != null
                ? request.allowCrossDistrict() : details.isAllowCrossDistrict();
        Integer nextMaxKm = nextAllowCross
                ? (request.maxTransportDistanceKm() != null
                        ? request.maxTransportDistanceKm() : details.getMaxTransportDistanceKm())
                : null;
        validateTransportRadius(nextAllowCross, nextMaxKm);
        details.setAllowCrossDistrict(nextAllowCross);
        details.setMaxTransportDistanceKm(nextMaxKm);

        Donation saved = donationRepository.save(donation);
        auditLogService.logAction(donation.getProvider().getUser(), "FOOD_DONATION_UPDATED", "DONATION",
                saved.getId().toString(), "Updated food donation details.");

        return donationMapper.toDonationResponse(saved, saved.getTargetNgo());
    }

    public static void validateFoodUnitNotKgOrLiters(String quantityUnit) {
        if (!StringUtils.hasText(quantityUnit)) {
            return;
        }
        String normalized = quantityUnit.trim().toUpperCase();
        if (!ALLOWED_FOOD_UNITS.contains(normalized)) {
            throw new BadRequestException(
                    "Food donations do not use KG or Liters as controlled quantity units; provide servings or meal portions.");
        }
    }

    private void validateUnservedConfirmed(Boolean confirmed) {
        if (!Boolean.TRUE.equals(confirmed)) {
            throw new BadRequestException("Only unserved food suitable for human consumption can enter the donation workflow.");
        }
    }

    private void validateServingMethod(ServingMethod method, String otherDescription) {
        if (method == ServingMethod.OTHER && !StringUtils.hasText(otherDescription)) {
            throw new BadRequestException("Please provide serving arrangement details when serving method is OTHER.");
        }
    }

    private void validateFoodDates(OffsetDateTime preparationDatetime, OffsetDateTime bestBeforeDatetime, OffsetDateTime availableUntil) {
        OffsetDateTime now = IstClock.now();
        if (!bestBeforeDatetime.isAfter(now)) {
            throw new BadRequestException("Expired food cannot be donated: best-before date and time must be in the future.");
        }
        if (!bestBeforeDatetime.isAfter(preparationDatetime)) {
            throw new BadRequestException("Best-before date and time must be after preparation date and time.");
        }
        if (availableUntil != null && !availableUntil.isAfter(now)) {
            throw new BadRequestException("Available-until date and time must be in the future.");
        }
    }

    private void validateTransportRadius(boolean allowCrossDistrict, Integer maxTransportDistanceKm) {
        if (allowCrossDistrict
                && (maxTransportDistanceKm == null || maxTransportDistanceKm < 1 || maxTransportDistanceKm > 1000)) {
            throw new BadRequestException(
                    "Please enter a maximum transport distance between 1 and 1000 km when enabling cross-district food donations.");
        }
    }
}
