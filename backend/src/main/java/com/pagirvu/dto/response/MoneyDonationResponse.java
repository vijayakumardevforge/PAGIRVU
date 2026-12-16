package com.pagirvu.dto.response;

import com.pagirvu.enums.MoneyConfirmationStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record MoneyDonationResponse(
        UUID id,
        UUID donorProviderId,
        String donorProviderName,
        UUID ngoId,
        String ngoTrustName,
        BigDecimal reportedAmount,
        String currency,
        LocalDate contributionDate,
        String referenceNote,
        String donorNote,
        MoneyConfirmationStatus confirmationStatus,
        BigDecimal confirmedAmount,
        String ngoNote,
        OffsetDateTime createdAt,
        OffsetDateTime confirmedAt
) {
}
