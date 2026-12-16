package com.pagirvu.dto.request;

import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.GoodsCondition;
import com.pagirvu.enums.GoodsUnit;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record UpdateGoodsDonationRequest(
        @Size(max = 200)
        String title,

        @Size(max = 3000)
        String description,

        GoodsCategory category,
        GoodsCondition itemCondition,

        @Min(1)
        Integer totalQuantity,

        GoodsUnit quantityUnit,
        LocalDate availabilityDate,
        OffsetDateTime availableUntil,
        UUID districtId,
        String districtName,

        @Size(max = 500)
        String pickupAddress
) {
}
