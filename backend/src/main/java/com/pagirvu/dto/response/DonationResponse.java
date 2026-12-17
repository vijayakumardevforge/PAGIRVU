package com.pagirvu.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.VerificationStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DonationResponse(
        UUID id,
        UUID providerId,
        String providerName,
        VerificationStatus providerVerificationStatus,
        UUID targetNgoId,
        String targetNgoName,
        DonationType donationType,
        String title,
        String description,
        DistrictResponse district,
        String pickupAddress,
        Double latitude,
        Double longitude,
        DonationStatus donationStatus,
        Integer activeRequestCount,
        OffsetDateTime availableUntil,
        FoodDonationDetailsResponse foodDetails,
        GoodsDonationDetailsResponse goodsDetails,
        DistanceInfoResponse distanceInfo,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
