package com.smarttransport.dto;

import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;

public final class PositionDtos {
    private PositionDtos() {
    }

    public record PositionRequest(
            @NotNull Long busId,
            @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @NotNull @PositiveOrZero Double vitesseKmh) {
    }

    public record BusPosition(Long busId, String immatriculation, Long ligneId, String ligneNumero,
                              Double latitude, Double longitude, Double vitesseKmh,
                              Integer nbPassagers, Integer capacite, boolean complet,
                              OffsetDateTime derniereMiseAJour) {
    }

    public record DriverPositionHistory(Long busId, String immatriculation, String ligneNumero,
                                        Double latitude, Double longitude, Double vitesseKmh,
                                        OffsetDateTime horodatage) {
    }
}
