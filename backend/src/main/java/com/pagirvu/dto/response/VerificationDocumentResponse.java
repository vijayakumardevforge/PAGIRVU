package com.pagirvu.dto.response;

import com.pagirvu.enums.DocumentType;
import com.pagirvu.enums.VerificationStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record VerificationDocumentResponse(
        UUID id,
        UUID providerId,
        UUID ngoId,
        DocumentType documentType,
        String customDocumentLabel,
        String originalFilename,
        String contentType,
        long fileSizeBytes,
        VerificationStatus verificationStatus,
        String rejectionReason,
        UUID reviewedByUserId,
        OffsetDateTime uploadedAt,
        OffsetDateTime reviewedAt
) {
}
