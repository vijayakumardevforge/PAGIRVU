package com.pagirvu.dto.response;

import com.pagirvu.enums.VerificationStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NgoProfileResponse(
        UUID id,
        UUID userId,
        String trustName,
        String contactPerson,
        String contactEmail,
        String contactPhone,
        DistrictResponse district,
        String address,
        Double latitude,
        Double longitude,
        String registrationDetails,
        boolean acceptsMoneyDonations,
        VerificationStatus verificationStatus,
        String rejectionReason,
        OffsetDateTime submittedForReviewAt,
        OffsetDateTime reviewedAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
