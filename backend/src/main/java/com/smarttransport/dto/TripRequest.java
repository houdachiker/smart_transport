package com.smarttransport.dto;

import java.time.LocalDateTime;

public record TripRequest(
        Long lineId,
        Long departureStopId,
        Long arrivalStopId,
        LocalDateTime departureTime,
        LocalDateTime arrivalTime,
        int passengerCount
) {}
