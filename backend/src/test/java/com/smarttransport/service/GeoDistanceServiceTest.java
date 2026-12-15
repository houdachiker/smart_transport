package com.smarttransport.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GeoDistanceServiceTest {
    private final GeoDistanceService service = new GeoDistanceService();

    @Test
    void calculatesCasablancaDistanceInKilometres() {
        double distance = service.haversineKm(33.5883, -7.5898, 33.5932, -7.6168);
        assertEquals(2.6, distance, 0.2);
    }
}
