package com.pagirvu.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateDeliveryRequest(
        @NotNull(message = "Donation request ID is required")
        UUID donationRequestId,

        @NotBlank(message = "Pickup contact is required")
        @Size(max = 150)
        String pickupContact,

        OffsetDateTime pickupScheduledAt,

        @Size(max = 1500)
        String deliveryNotes
) {
}
