package com.pagirvu.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

/**
 * Pure Haversine distance utility strictly for FOOD donations.
 * Returns empty when coordinates are missing—never fabricates coordinates.
 */
public final class HaversineDistanceCalculator {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private HaversineDistanceCalculator() {
    }

    public static Optional<Double> calculateStraightLineKm(
            Double lat1,
            Double lon1,
            Double lat2,
            Double lon2
    ) {
        if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
            return Optional.empty();
        }
        if (Math.abs(lat1) > 90.0 || Math.abs(lat2) > 90.0 || Math.abs(lon1) > 180.0 || Math.abs(lon2) > 180.0) {
            return Optional.empty();
        }
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        double km = EARTH_RADIUS_KM * c;
        double rounded = BigDecimal.valueOf(km).setScale(2, RoundingMode.HALF_UP).doubleValue();
        return Optional.of(rounded);
    }
}
