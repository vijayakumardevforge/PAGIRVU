package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record RespondToRequirementRequest(
        @NotNull(message = "Donation listing ID is required")
        UUID donationId,

        @NotNull(message = "Proposed quantity is required")
        @Min(value = 1, message = "Proposed quantity must be at least 1")
        Integer proposedQuantity,

        @Size(max = 1500)
        String note
) {
}
