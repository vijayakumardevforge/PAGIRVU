package com.pagirvu.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record NgoPaymentDetailsResponse(
        UUID id,
        UUID ngoId,
        String trustName,
        String contactPerson,
        String contactEmail,
        String contactPhone,
        String bankName,
        String branchName,
        String accountHolderName,
        String maskedAccountNumber,
        String accountNumber,
        String ifscCode,
        String upiId,
        boolean hasQrImage,
        String qrOriginalFilename,
        String qrDownloadUrl,
        String paymentInstructions,
        OffsetDateTime updatedAt
) {
}
