package com.smarttransport.service;

import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZonedDateTime;

@Component
public class SimulatedTrafficProvider implements TrafficProvider {
    @Override
    public double circulationFactor(ZonedDateTime dateTime) {
        DayOfWeek day = dateTime.getDayOfWeek();
        if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
            return 1.1;
        }

        LocalTime time = dateTime.toLocalTime();
        if (!time.isBefore(LocalTime.of(7, 30)) && time.isBefore(LocalTime.of(9, 30))) {
            return 1.7;
        }
        if (!time.isBefore(LocalTime.of(12, 0)) && time.isBefore(LocalTime.of(14, 0))) {
            return 1.3;
        }
        if (!time.isBefore(LocalTime.of(17, 0)) && time.isBefore(LocalTime.of(19, 30))) {
            return 1.8;
        }
        return 1.0;
    }
}
