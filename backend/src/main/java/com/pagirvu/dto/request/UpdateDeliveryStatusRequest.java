package com.pagirvu.dto.request;

import com.pagirvu.enums.DeliveryStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record UpdateDeliveryStatusRequest(
        @NotNull(message = "Delivery status is required")
        DeliveryStatus deliveryStatus,

        @Size(max = 150)
        String pickupContact,

        OffsetDateTime pickupScheduledAt,

        @Size(max = 1500)
        String deliveryNotes
) {
}
