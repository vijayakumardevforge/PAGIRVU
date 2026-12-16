package com.pagirvu.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.pagirvu.enums.DeliveryStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.RequestStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DonationRequestResponse(
        UUID id,
        UUID donationId,
        String donationTitle,
        DonationType donationType,
        UUID providerId,
        String providerName,
        UUID ngoId,
        String ngoTrustName,
        Integer requestedQuantity,
        Integer revisedQuantity,
        String initiatedBy,
        UUID requirementId,
        String quantityUnit,
        String requestMessage,
        RequestStatus requestStatus,
        OffsetDateTime requestedAt,
        OffsetDateTime respondedAt,
        String responseMessage,
        DistanceInfoResponse distanceInfo,
        UUID deliveryId,
        DeliveryStatus deliveryStatus
) {
}
