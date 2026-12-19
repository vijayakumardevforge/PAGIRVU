package com.pagirvu.dto.response;

import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.RequirementStatus;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record RequirementResponse(
        UUID id,
        UUID ngoId,
        String ngoTrustName,
        DonationType donationType,
        String title,
        MealCategory mealCategory,
        GoodsCategory goodsCategory,
        String description,
        Integer requiredQuantity,
        Integer estimatedPeople,
        String quantityUnit,
        LocalDate requiredDate,
        String location,
        String notes,
        RequirementStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
