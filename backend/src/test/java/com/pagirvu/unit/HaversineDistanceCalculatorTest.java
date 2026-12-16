package com.pagirvu.unit;

import com.pagirvu.util.HaversineDistanceCalculator;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class HaversineDistanceCalculatorTest {

    @Test
    void calculatesApproximateStraightLineDistanceBetweenChennaiAndMadurai() {
        Optional<Double> km = HaversineDistanceCalculator.calculateStraightLineKm(
                13.0827, 80.2707, // Chennai
                9.9252, 78.1198   // Madurai
        );
        assertThat(km).isPresent();
        assertThat(km.get()).isCloseTo(422.0, within(15.0));
    }

    @Test
    void returnsEmptyWhenAnyCoordinateIsMissingWithoutFabricating() {
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(null, 80.27, 13.08, 80.27)).isEmpty();
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(13.08, null, 13.08, 80.27)).isEmpty();
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(13.08, 80.27, null, 80.27)).isEmpty();
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(13.08, 80.27, 13.08, null)).isEmpty();
    }

    @Test
    void rejectsOutOfRangeCoordinatesSafely() {
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(95.0, 80.27, 13.08, 80.27)).isEmpty();
        assertThat(HaversineDistanceCalculator.calculateStraightLineKm(13.08, 185.0, 13.08, 80.27)).isEmpty();
    }
}
