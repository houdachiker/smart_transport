package com.smarttransport.service;

import org.junit.jupiter.api.Test;

import java.time.*;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SimulatedTrafficProviderTest {
    private final SimulatedTrafficProvider provider = new SimulatedTrafficProvider();

    @Test
    void usesMorningPeakFactorOnWeekday() {
        ZonedDateTime time = ZonedDateTime.of(
                LocalDate.of(2026, 11, 9), LocalTime.of(8, 0), ZoneId.of("Africa/Casablanca"));
        assertEquals(1.7, provider.circulationFactor(time));
    }

    @Test
    void usesLowerFactorOnWeekend() {
        ZonedDateTime time = ZonedDateTime.of(
                LocalDate.of(2026, 11, 14), LocalTime.of(8, 0), ZoneId.of("Africa/Casablanca"));
        assertEquals(1.1, provider.circulationFactor(time));
    }
}
