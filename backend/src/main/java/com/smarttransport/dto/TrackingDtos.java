package com.smarttransport.dto;

import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.List;

public final class TrackingDtos {
    private TrackingDtos() {
    }

    public record SuiviRequest(
            @NotNull Long ligneId,
            @NotNull Long stationMonteeId,
            @NotNull Long stationDestinationId,
            @DecimalMin("-90.0") @DecimalMax("90.0") Double latitudeVoyageur,
            @DecimalMin("-180.0") @DecimalMax("180.0") Double longitudeVoyageur) {
    }

    public record SuiviResponse(Long id, Long ligneId, String ligneNumero, Long stationMonteeId,
                                String stationMontee, Long stationDestinationId, String stationDestination,
                                Double latitudeVoyageur, Double longitudeVoyageur,
                                boolean actif, OffsetDateTime dateCreation) {
    }

    public record NotificationResponse(Long id, String type, String message, OffsetDateTime dateEnvoi,
                                       boolean lue, Long ligneId, Long busId) {
    }
}
