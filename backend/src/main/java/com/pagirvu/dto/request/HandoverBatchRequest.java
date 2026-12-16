package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record HandoverBatchRequest(
        @NotNull(message = "Donation request ID is required")
        UUID donationRequestId,

        @Size(max = 120)
        String batchLabel,

        @NotNull(message = "Quantity sent is required")
        @Min(value = 1, message = "Quantity sent must be at least 1")
        Integer quantitySent,

        @NotBlank(message = "Pickup or handover contact is required")
        @Size(max = 150)
        String pickupContact,

        @Size(max = 1500)
        String conditionNote
) {
}
