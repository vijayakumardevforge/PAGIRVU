package com.pagirvu.dto.response;

import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.enums.VerificationStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ProviderProfileResponse(
        UUID id,
        UUID userId,
        String providerName,
        ProviderClassification providerClassification,
        boolean individualOrganizer,
        boolean offersFood,
        boolean offersGoods,
        String registrationNumber,
        String contactEmail,
        String contactPhone,
        DistrictResponse district,
        String address,
        Double latitude,
        Double longitude,
        String description,
        VerificationStatus verificationStatus,
        String rejectionReason,
        OffsetDateTime submittedForReviewAt,
        OffsetDateTime reviewedAt,
        EventOrganiserDetailsResponse eventOrganiserDetails,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
