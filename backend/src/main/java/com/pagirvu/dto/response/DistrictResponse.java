package com.pagirvu.dto.response;

import java.util.UUID;

public record DistrictResponse(
        UUID id,
        String districtName,
        String districtCode
) {
}
