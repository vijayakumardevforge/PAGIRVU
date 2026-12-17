package com.pagirvu.dto.request;

import com.pagirvu.enums.FoodType;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.ServingMethod;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UpdateFoodDonationRequest(
        @Size(max = 200)
        String title,

        @Size(max = 3000)
        String description,

        FoodType foodType,
        MealCategory mealCategory,

        @Size(max = 3000)
        String preparationPackagingDescription,

        ServingMethod servingMethod,

        @Size(max = 1000)
        String otherServingDescription,

        @Min(1)
        @Max(100000)
        Integer servingsCount,

        @Size(max = 30)
        String quantityUnit,

        OffsetDateTime preparationDatetime,
        OffsetDateTime bestBeforeDatetime,
        OffsetDateTime availableUntil,

        @Size(max = 1500)
        String storageInstructions,

        @Size(max = 1500)
        String foodSafetyInformation,

        Boolean unservedHumanConsumableConfirmed,
        UUID districtId,
        String districtName,

        @Size(max = 500)
        String pickupAddress,

        @DecimalMin("-90.0")
        @DecimalMax("90.0")
        Double latitude,

        @DecimalMax("180.0")
        @DecimalMin("-180.0")
        Double longitude,

        Boolean clearCoordinates,

        Boolean allowCrossDistrict,

        @Min(value = 1, message = "Maximum transport distance must be at least 1 km")
        @Max(value = 1000, message = "Maximum transport distance cannot exceed 1000 km")
        Integer maxTransportDistanceKm
) {
}
