package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public record CreateDistributionRequest(
        @NotNull(message = "Delivery / handover ID is required")
        UUID deliveryId,

        @NotNull(message = "Distributed quantity is required")
        @Min(value = 1, message = "Distributed quantity must be at least 1")
        Integer distributedQuantity,

        @NotNull(message = "Distribution date is required")
        LocalDate distributionDate,

        @NotBlank(message = "Beneficiary summary is required")
        @Size(max = 255)
        String beneficiarySummary,

        @Size(max = 2000)
        String notes
) {
}
