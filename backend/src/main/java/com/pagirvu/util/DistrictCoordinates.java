package com.pagirvu.util;

import java.util.Map;
import java.util.Optional;

/**
 * District headquarters reference coordinates for all 38 Tamil Nadu districts,
 * used strictly to evaluate cross-district food transport distance eligibility
 * when exact user/donation coordinates are absent.
 */
public final class DistrictCoordinates {

    private static final Map<String, double[]> DISTRICT_COORDS = Map.ofEntries(
            Map.entry("ariyalur", new double[]{11.1401, 79.0786}),
            Map.entry("chengalpattu", new double[]{12.6921, 79.9760}),
            Map.entry("chennai", new double[]{13.0827, 80.2707}),
            Map.entry("coimbatore", new double[]{11.0168, 76.9558}),
            Map.entry("cuddalore", new double[]{11.7480, 79.7714}),
            Map.entry("dharmapuri", new double[]{12.1211, 78.1582}),
            Map.entry("dindigul", new double[]{10.3624, 77.9695}),
            Map.entry("erode", new double[]{11.3410, 77.7172}),
            Map.entry("kallakurichi", new double[]{11.7383, 78.9639}),
            Map.entry("kancheepuram", new double[]{12.8342, 79.7036}),
            Map.entry("kanniyakumari", new double[]{8.0883, 77.5385}),
            Map.entry("karur", new double[]{10.9601, 78.0766}),
            Map.entry("krishnagiri", new double[]{12.5186, 78.2137}),
            Map.entry("madurai", new double[]{9.9252, 78.1198}),
            Map.entry("mayiladuthurai", new double[]{11.1018, 79.6524}),
            Map.entry("nagapattinam", new double[]{10.7672, 79.8449}),
            Map.entry("namakkal", new double[]{11.2189, 78.1674}),
            Map.entry("nilgiris", new double[]{11.4102, 76.6950}),
            Map.entry("perambalur", new double[]{11.2342, 78.8807}),
            Map.entry("pudukkottai", new double[]{10.3833, 78.8001}),
            Map.entry("ramanathapuram", new double[]{9.3639, 78.8395}),
            Map.entry("ranipet", new double[]{12.9270, 79.3190}),
            Map.entry("salem", new double[]{11.6643, 78.1460}),
            Map.entry("sivaganga", new double[]{9.8433, 78.4809}),
            Map.entry("tenkasi", new double[]{8.9598, 77.3161}),
            Map.entry("thanjavur", new double[]{10.7870, 79.1378}),
            Map.entry("theni", new double[]{10.0104, 77.4768}),
            Map.entry("thoothukudi", new double[]{8.7642, 78.1348}),
            Map.entry("tiruchirappalli", new double[]{10.7905, 78.7047}),
            Map.entry("tirunelveli", new double[]{8.7139, 77.7567}),
            Map.entry("tirupathur", new double[]{12.4950, 78.5678}),
            Map.entry("tiruppur", new double[]{11.1085, 77.3411}),
            Map.entry("tiruvallur", new double[]{13.1439, 79.9089}),
            Map.entry("tiruvannamalai", new double[]{12.2253, 79.0747}),
            Map.entry("tiruvarur", new double[]{10.7661, 79.6344}),
            Map.entry("vellore", new double[]{12.9165, 79.1325}),
            Map.entry("viluppuram", new double[]{11.9401, 79.4861}),
            Map.entry("virudhunagar", new double[]{9.5680, 77.9624})
    );

    private DistrictCoordinates() {
    }

    public static Optional<Double> betweenDistrictsKm(String districtA, String districtB) {
        if (districtA == null || districtB == null) {
            return Optional.empty();
        }
        String a = districtA.trim().toLowerCase();
        String b = districtB.trim().toLowerCase();
        if (a.equals(b)) {
            return Optional.of(0.0);
        }
        double[] coordsA = DISTRICT_COORDS.get(a);
        double[] coordsB = DISTRICT_COORDS.get(b);
        if (coordsA == null || coordsB == null) {
            return Optional.empty();
        }
        return HaversineDistanceCalculator.calculateStraightLineKm(coordsA[0], coordsA[1], coordsB[0], coordsB[1]);
    }
}
