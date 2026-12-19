package com.pagirvu.dto.request;

import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.MealCategory;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateRequirementRequest(
        @NotNull(message = "Donation type is required")
        DonationType donationType,

        @NotBlank(message = "Title is required")
        @Size(max = 200)
        String title,

        MealCategory mealCategory,
        GoodsCategory goodsCategory,

        @Size(max = 2000)
        String description,

        @NotNull(message = "Required quantity is required")
        @Min(value = 1, message = "Required quantity must be at least 1")
        @Max(value = 100000, message = "Required quantity cannot exceed 100000")
        Integer requiredQuantity,

        @Min(value = 1, message = "Estimated people must be at least 1")
        @Max(value = 100000, message = "Estimated people cannot exceed 100000")
        Integer estimatedPeople,

        @NotBlank(message = "Quantity unit is required")
        @Size(max = 30)
        String quantityUnit,

        @NotNull(message = "Required date is required")
        LocalDate requiredDate,

        @NotBlank(message = "Location is required")
        @Size(max = 500)
        String location,

        @Size(max = 2000)
        String notes
) {
}
