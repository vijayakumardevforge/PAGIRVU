package com.pagirvu.mapper;

import com.pagirvu.dto.response.*;
import com.pagirvu.entity.*;
import com.pagirvu.enums.DonationType;
import com.pagirvu.util.DistrictCoordinates;
import com.pagirvu.util.HaversineDistanceCalculator;
import org.springframework.stereotype.Component;

import java.util.Objects;
import java.util.Optional;

@Component
public class DonationMapper {

    private final DistrictMapper districtMapper;

    public DonationMapper(DistrictMapper districtMapper) {
        this.districtMapper = districtMapper;
    }

    public FoodDonationDetailsResponse toFoodDetailsResponse(FoodDonationDetails details) {
        if (details == null) {
            return null;
        }
        return new FoodDonationDetailsResponse(
                details.getId(),
                details.getFoodType(),
                details.getMealCategory(),
                details.getPreparationPackagingDescription(),
                details.getServingMethod(),
                details.getOtherServingDescription(),
                details.getServingsCount(),
                details.getRemainingServings(),
                "SERVINGS",
                details.getPreparationDatetime(),
                details.getBestBeforeDatetime(),
                details.getStorageInstructions(),
                details.getFoodSafetyInformation(),
                details.isUnservedHumanConsumableConfirmed(),
                details.isAllowCrossDistrict(),
                details.getMaxTransportDistanceKm()
        );
    }

    public boolean isNgoEligibleForFoodDonation(Donation donation, NgoProfile ngo) {
        if (donation.getDonationType() != DonationType.FOOD || ngo == null) {
            return true;
        }
        if (donation.getTargetNgo() != null) {
            return donation.getTargetNgo().getId().equals(ngo.getId());
        }
        if (Objects.equals(donation.getDistrict().getId(), ngo.getDistrict().getId())) {
            return true;
        }
        FoodDonationDetails details = donation.getFoodDetails();
        if (details == null
                || !details.isAllowCrossDistrict()
                || details.getMaxTransportDistanceKm() == null
                || details.getMaxTransportDistanceKm() <= 0) {
            return false;
        }
        Double sourceLat = donation.getLatitude() != null
                ? donation.getLatitude() : donation.getProvider().getLatitude();
        Double sourceLon = donation.getLongitude() != null
                ? donation.getLongitude() : donation.getProvider().getLongitude();

        Optional<Double> effectiveKm = HaversineDistanceCalculator.calculateStraightLineKm(
                sourceLat, sourceLon, ngo.getLatitude(), ngo.getLongitude()
        );
        if (effectiveKm.isEmpty()) {
            effectiveKm = DistrictCoordinates.betweenDistrictsKm(
                    donation.getDistrict().getDistrictName(),
                    ngo.getDistrict().getDistrictName()
            );
        }
        return effectiveKm.isPresent() && effectiveKm.get() <= details.getMaxTransportDistanceKm();
    }

    public GoodsDonationDetailsResponse toGoodsDetailsResponse(GoodsDonationDetails details) {
        if (details == null) {
            return null;
        }
        return new GoodsDonationDetailsResponse(
                details.getId(),
                details.getCategory(),
                details.getItemCondition(),
                details.getTotalQuantity(),
                details.getRemainingQuantity(),
                details.getQuantityUnit(),
                details.getAvailabilityDate()
        );
    }

    public DistanceInfoResponse buildFoodDistanceInfo(Donation donation, NgoProfile ngo) {
        if (donation.getDonationType() != DonationType.FOOD || ngo == null) {
            return null;
        }
        Double sourceLat = donation.getLatitude() != null ? donation.getLatitude() : donation.getProvider().getLatitude();
        Double sourceLon = donation.getLongitude() != null ? donation.getLongitude() : donation.getProvider().getLongitude();
        String providerDistrict = donation.getDistrict().getDistrictName();
        String ngoDistrict = ngo.getDistrict().getDistrictName();
        boolean sameDistrict = Objects.equals(donation.getDistrict().getId(), ngo.getDistrict().getId());

        Optional<Double> km = HaversineDistanceCalculator.calculateStraightLineKm(
                sourceLat, sourceLon, ngo.getLatitude(), ngo.getLongitude()
        );

        if (km.isPresent()) {
            return new DistanceInfoResponse(
                    true,
                    km.get(),
                    "APPROXIMATE_STRAIGHT_LINE_HAVERSINE",
                    sameDistrict,
                    providerDistrict,
                    ngoDistrict,
                    "Approximate straight-line distance computed via Haversine formula; actual road distance may vary."
            );
        }

        return new DistanceInfoResponse(
                false,
                null,
                "UNAVAILABLE",
                sameDistrict,
                providerDistrict,
                ngoDistrict,
                "Distance unavailable because geographical coordinates were not provided for one or both locations."
        );
    }

    public DonationResponse toDonationResponse(Donation donation, NgoProfile viewerNgoOrNull) {
        return toDonationResponse(donation, viewerNgoOrNull, 0);
    }

    public DonationResponse toDonationResponse(
            Donation donation,
            NgoProfile viewerNgoOrNull,
            int activeRequestCount
    ) {
        boolean isFood = donation.getDonationType() == DonationType.FOOD;
        DistanceInfoResponse distanceInfo = isFood ? buildFoodDistanceInfo(donation, viewerNgoOrNull) : null;

        return new DonationResponse(
                donation.getId(),
                donation.getProvider().getId(),
                donation.getProvider().getProviderName(),
                donation.getProvider().getVerificationStatus(),
                donation.getTargetNgo() != null ? donation.getTargetNgo().getId() : null,
                donation.getTargetNgo() != null ? donation.getTargetNgo().getTrustName() : null,
                donation.getDonationType(),
                donation.getTitle(),
                donation.getDescription(),
                districtMapper.toResponse(donation.getDistrict()),
                donation.getPickupAddress(),
                isFood ? donation.getLatitude() : null,
                isFood ? donation.getLongitude() : null,
                donation.getDonationStatus(),
                Math.max(0, activeRequestCount),
                donation.getAvailableUntil(),
                isFood ? toFoodDetailsResponse(donation.getFoodDetails()) : null,
                isFood ? null : toGoodsDetailsResponse(donation.getGoodsDetails()),
                distanceInfo,
                donation.getCreatedAt(),
                donation.getUpdatedAt()
        );
    }

    public DonationRequestResponse toRequestResponse(DonationRequest req, Delivery deliveryOrNull) {
        Donation donation = req.getDonation();
        boolean isFood = donation.getDonationType() == DonationType.FOOD;
        String quantityUnit = isFood
                ? "SERVINGS"
                : (donation.getGoodsDetails() != null ? donation.getGoodsDetails().getQuantityUnit().name() : "UNITS");
        DistanceInfoResponse distanceInfo = isFood ? buildFoodDistanceInfo(donation, req.getNgo()) : null;

        return new DonationRequestResponse(
                req.getId(),
                donation.getId(),
                donation.getTitle(),
                donation.getDonationType(),
                donation.getProvider().getId(),
                donation.getProvider().getProviderName(),
                req.getNgo().getId(),
                req.getNgo().getTrustName(),
                req.getRequestedQuantity(),
                req.getRevisedQuantity(),
                req.getInitiatedBy(),
                req.getRequirement() != null ? req.getRequirement().getId() : null,
                quantityUnit,
                req.getRequestMessage(),
                req.getRequestStatus(),
                req.getRequestedAt(),
                req.getRespondedAt(),
                req.getResponseMessage(),
                distanceInfo,
                deliveryOrNull != null ? deliveryOrNull.getId() : null,
                deliveryOrNull != null ? deliveryOrNull.getDeliveryStatus() : null
        );
    }

    public DeliveryResponse toDeliveryResponse(Delivery delivery) {
        DonationRequest req = delivery.getDonationRequest();
        Donation donation = req.getDonation();
        return new DeliveryResponse(
                delivery.getId(),
                req.getId(),
                donation.getId(),
                donation.getTitle(),
                donation.getDonationType(),
                donation.getProvider().getId(),
                donation.getProvider().getProviderName(),
                req.getNgo().getId(),
                req.getNgo().getTrustName(),
                req.getRequestedQuantity(),
                delivery.getBatchLabel(),
                delivery.getQuantitySent(),
                delivery.getQuantityReceived(),
                delivery.getConditionNote(),
                delivery.isDiscrepancyFlagged(),
                delivery.getDiscrepancyResolutionNote(),
                delivery.getPickupContact(),
                delivery.getPickupScheduledAt(),
                delivery.getActualPickupAt(),
                delivery.getDeliveryCompletedAt(),
                delivery.getDeliveryStatus(),
                delivery.getDeliveryNotes(),
                delivery.getUpdatedAt()
        );
    }

    public RequirementResponse toRequirementResponse(ResourceRequirement req) {
        return new RequirementResponse(
                req.getId(),
                req.getNgo().getId(),
                req.getNgo().getTrustName(),
                req.getDonationType(),
                req.getTitle(),
                req.getMealCategory(),
                req.getGoodsCategory(),
                req.getDescription(),
                req.getRequiredQuantity(),
                req.getEstimatedPeople() != null ? req.getEstimatedPeople() : req.getRequiredQuantity(),
                req.getQuantityUnit(),
                req.getRequiredDate(),
                req.getLocation(),
                req.getNotes(),
                req.getStatus(),
                req.getCreatedAt(),
                req.getUpdatedAt()
        );
    }

    public DistributionRecordResponse toDistributionResponse(DistributionRecord rec) {
        return new DistributionRecordResponse(
                rec.getId(),
                rec.getDelivery().getId(),
                rec.getNgo().getId(),
                rec.getNgo().getTrustName(),
                rec.getDonationType(),
                rec.getDistributedQuantity(),
                rec.getDistributionDate(),
                rec.getBeneficiarySummary(),
                rec.getNotes(),
                rec.getCreatedAt()
        );
    }

    public MoneyDonationResponse toMoneyDonationResponse(MoneyDonation m) {
        return new MoneyDonationResponse(
                m.getId(),
                m.getDonorProvider().getId(),
                m.getDonorProvider().getProviderName(),
                m.getNgo().getId(),
                m.getNgo().getTrustName(),
                m.getReportedAmount(),
                m.getCurrency(),
                m.getContributionDate(),
                m.getReferenceNote(),
                m.getDonorNote(),
                m.getConfirmationStatus(),
                m.getConfirmedAmount(),
                m.getNgoNote(),
                m.getCreatedAt(),
                m.getConfirmedAt()
        );
    }

    public ContactMessageResponse toContactMessageResponse(ContactMessage msg) {
        return new ContactMessageResponse(
                msg.getId(),
                msg.getName(),
                msg.getEmail(),
                msg.getOrganisationName(),
                msg.getSubject(),
                msg.getMessage(),
                msg.getSubmittedAt()
        );
    }
}
