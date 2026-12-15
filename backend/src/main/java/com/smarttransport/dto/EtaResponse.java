package com.smarttransport.dto;

public record EtaResponse(
        Long stopId,
        String stopName,
        Long lineId,
        String lineName,
        Long busId,
        String immatriculation,
        boolean complet,
        int estimatedArrivalMinutes,
        double confidence
) {
}
