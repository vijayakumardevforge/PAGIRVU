package com.pagirvu.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record DecideMoneyDonationRequest(
        @NotNull(message = "Confirmed amount is required")
        @DecimalMin(value = "0.00", message = "Confirmed amount cannot be negative")
        BigDecimal confirmedAmount,

        @Size(max = 2000)
        String ngoNote
) {
}
