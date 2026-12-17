package com.pagirvu.util;

import com.pagirvu.exception.BadRequestException;

/**
 * Shared validation and safe update resolution for optional latitude/longitude coordinate pairs.
 */
public final class CoordinateUtils {

    private CoordinateUtils() {
    }

    public static void validatePair(Double latitude, Double longitude) {
        if ((latitude == null) != (longitude == null)) {
            throw new BadRequestException("Both latitude and longitude must be provided together.");
        }
        if (latitude != null) {
            if (!Double.isFinite(latitude) || Math.abs(latitude) > 90.0) {
                throw new BadRequestException("Latitude must be between -90.0 and 90.0.");
            }
            if (!Double.isFinite(longitude) || Math.abs(longitude) > 180.0) {
                throw new BadRequestException("Longitude must be between -180.0 and 180.0.");
            }
        }
    }

    public static Double[] resolveUpdatedPair(
            Double currentLat,
            Double currentLon,
            Double reqLat,
            Double reqLon,
            Boolean clearCoordinates
    ) {
        if (Boolean.TRUE.equals(clearCoordinates)) {
            return new Double[]{null, null};
        }
        validatePair(reqLat, reqLon);
        if (reqLat != null) {
            return new Double[]{reqLat, reqLon};
        }
        return new Double[]{currentLat, currentLon};
    }
}
