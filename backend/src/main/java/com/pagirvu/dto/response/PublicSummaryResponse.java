package com.pagirvu.dto.response;

import java.math.BigDecimal;

public record PublicSummaryResponse(
        long verifiedProvidersCount,
        long verifiedNgosCount,
        long totalFoodServingsShared,
        long totalGoodsUnitsDonated,
        BigDecimal confirmedMoneyTotal
) {
}
