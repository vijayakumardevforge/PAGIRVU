package com.pagirvu.dto.response;

import com.pagirvu.enums.FoodType;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.ServingMethod;

import java.time.OffsetDateTime;
import java.util.UUID;

public record FoodDonationDetailsResponse(
        UUID id,
        FoodType foodType,
        MealCategory mealCategory,
        String preparationPackagingDescription,
        ServingMethod servingMethod,
        String otherServingDescription,
        Integer servingsCount,
        Integer remainingServings,
        String unit,
        OffsetDateTime preparationDatetime,
        OffsetDateTime bestBeforeDatetime,
        String storageInstructions,
        String foodSafetyInformation,
        boolean unservedHumanConsumableConfirmed,
        boolean allowCrossDistrict,
        Integer maxTransportDistanceKm
) {
}
