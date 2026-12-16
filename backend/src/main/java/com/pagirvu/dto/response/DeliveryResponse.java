package com.pagirvu.dto.response;

import com.pagirvu.enums.DeliveryStatus;
import com.pagirvu.enums.DonationType;

import java.time.OffsetDateTime;
import java.util.UUID;

public record DeliveryResponse(
        UUID id,
        UUID donationRequestId,
        UUID donationId,
        String donationTitle,
        DonationType donationType,
        UUID providerId,
        String providerName,
        UUID ngoId,
        String ngoTrustName,
        Integer requestedQuantity,
        String batchLabel,
        Integer quantitySent,
        Integer quantityReceived,
        String conditionNote,
        boolean discrepancyFlagged,
        String discrepancyResolutionNote,
        String pickupContact,
        OffsetDateTime pickupScheduledAt,
        OffsetDateTime actualPickupAt,
        OffsetDateTime deliveryCompletedAt,
        DeliveryStatus deliveryStatus,
        String deliveryNotes,
        OffsetDateTime updatedAt
) {
}
