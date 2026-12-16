package com.pagirvu.dto.request;

import com.pagirvu.enums.FoodType;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.ServingMethod;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateFoodDonationRequest(
        @NotBlank(message = "Food title is required")
        @Size(max = 200)
        String title,

        @NotBlank(message = "Description is required")
        @Size(max = 3000)
        String description,

        @NotNull(message = "Food type is required")
        FoodType foodType,

        @NotNull(message = "Meal category is required")
        MealCategory mealCategory,

        @NotBlank(message = "Preparation and packaging description is required")
        @Size(max = 3000)
        String preparationPackagingDescription,

        @NotNull(message = "Serving method is required")
        ServingMethod servingMethod,

        @Size(max = 1000)
        String otherServingDescription,

        @NotNull(message = "Servings count is required")
        @Min(value = 1, message = "Servings count must be at least 1")
        @Max(value = 100000, message = "Servings count exceeds maximum allowed")
        Integer servingsCount,

        @Size(max = 30)
        String quantityUnit,

        @NotNull(message = "Preparation date and time is required")
        OffsetDateTime preparationDatetime,

        @NotNull(message = "Best-before date and time is required")
        OffsetDateTime bestBeforeDatetime,

        OffsetDateTime availableUntil,

        @Size(max = 1500)
        String storageInstructions,

        @Size(max = 1500)
        String foodSafetyInformation,

        @NotNull(message = "Unserved human consumable confirmation is required")
        Boolean unservedHumanConsumableConfirmed,

        UUID districtId,
        String districtName,

        @NotBlank(message = "Pickup address is required")
        @Size(max = 500)
        String pickupAddress,

        @DecimalMin("-90.0")
        @DecimalMax("90.0")
        Double latitude,

        @DecimalMin("-180.0")
        @DecimalMax("180.0")
        Double longitude,

        UUID targetNgoId,

        Boolean allowCrossDistrict,

        @Min(value = 1, message = "Maximum transport distance must be at least 1 km")
        @Max(value = 1000, message = "Maximum transport distance cannot exceed 1000 km")
        Integer maxTransportDistanceKm
) {
}
