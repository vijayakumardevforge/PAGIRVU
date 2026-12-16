package com.pagirvu.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DistanceInfoResponse(
        boolean distanceAvailable,
        Double approximateDistanceKm,
        String distanceType,
        boolean sameDistrict,
        String providerDistrict,
        String ngoDistrict,
        String note
) {
}
