package com.pagirvu.dto.response;

public record ServerTimeResponse(
        long epochMs,
        String isoIst,
        String istDate,
        String timeZone,
        String offsetLabel
) {
}
