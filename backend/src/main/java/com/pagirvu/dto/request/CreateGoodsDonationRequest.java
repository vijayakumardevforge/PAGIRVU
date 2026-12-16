package com.pagirvu.dto.request;

import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.GoodsCondition;
import com.pagirvu.enums.GoodsUnit;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CreateGoodsDonationRequest(
        @NotBlank(message = "Item title is required")
        @Size(max = 200)
        String title,

        @NotBlank(message = "Description is required")
        @Size(max = 3000)
        String description,

        @NotNull(message = "Goods category is required")
        GoodsCategory category,

        @NotNull(message = "Item condition is required")
        GoodsCondition itemCondition,

        @NotNull(message = "Total quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 1000000, message = "Quantity exceeds maximum allowed")
        Integer totalQuantity,

        @NotNull(message = "Quantity unit is required")
        GoodsUnit quantityUnit,

        @NotNull(message = "Availability date is required")
        LocalDate availabilityDate,

        OffsetDateTime availableUntil,

        UUID districtId,
        String districtName,

        @NotBlank(message = "Pickup address is required")
        @Size(max = 500)
        String pickupAddress,

        UUID targetNgoId
) {
}
