package com.pagirvu.dto.response;

import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.GoodsCondition;
import com.pagirvu.enums.GoodsUnit;

import java.time.LocalDate;
import java.util.UUID;

public record GoodsDonationDetailsResponse(
        UUID id,
        GoodsCategory category,
        GoodsCondition itemCondition,
        Integer totalQuantity,
        Integer remainingQuantity,
        GoodsUnit quantityUnit,
        LocalDate availabilityDate
) {
}
