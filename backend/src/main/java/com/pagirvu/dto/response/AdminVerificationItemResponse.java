package com.pagirvu.dto.response;

import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.enums.VerificationStatus;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record AdminVerificationItemResponse(
        UUID providerId,
        String providerName,
        ProviderClassification providerClassification,
        boolean individualOrganizer,
        DistrictResponse district,
        VerificationStatus verificationStatus,
        OffsetDateTime submittedForReviewAt,
        String rejectionReason,
        String reviewedByEmail,
        OffsetDateTime reviewedAt,
        EventOrganiserDetailsResponse eventOrganiserDetails,
        List<VerificationDocumentResponse> documents
) {
}
