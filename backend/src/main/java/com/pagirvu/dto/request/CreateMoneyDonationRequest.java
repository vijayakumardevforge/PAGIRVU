package com.pagirvu.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateMoneyDonationRequest(
        @NotNull(message = "NGO ID is required")
        UUID ngoId,

        @NotNull(message = "Reported amount is required")
        @DecimalMin(value = "1.00", message = "Reported amount must be greater than zero")
        BigDecimal reportedAmount,

        @Size(max = 10)
        String currency,

        @NotNull(message = "Contribution date is required")
        LocalDate contributionDate,

        @NotBlank(message = "Payment reference note is required")
        @Size(max = 200)
        String referenceNote,

        @Size(max = 2000)
        String donorNote
) {
}
