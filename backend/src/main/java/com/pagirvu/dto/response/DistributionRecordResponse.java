package com.pagirvu.dto.response;

import com.pagirvu.enums.DonationType;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record DistributionRecordResponse(
        UUID id,
        UUID deliveryId,
        UUID ngoId,
        String ngoTrustName,
        DonationType donationType,
        Integer distributedQuantity,
        LocalDate distributionDate,
        String beneficiarySummary,
        String notes,
        OffsetDateTime createdAt
) {
}
