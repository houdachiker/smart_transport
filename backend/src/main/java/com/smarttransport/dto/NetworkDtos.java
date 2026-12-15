package com.smarttransport.dto;

import com.smarttransport.model.*;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;
import java.time.LocalTime;
import java.util.List;

public final class NetworkDtos {
    private NetworkDtos() {
    }

    public record LigneRequest(
            @NotBlank @Size(max = 30) String numero,
            @NotBlank @Size(max = 150) String nom,
            boolean actif,
            @NotNull @Positive Integer frequenceTheoriqueMin) {
    }

    public record LigneResponse(Long id, String numero, String nom, boolean actif,
                                Integer frequenceTheoriqueMin, List<Long> stationIds) {
        public static LigneResponse from(Ligne ligne) {
            return new LigneResponse(ligne.getId(), ligne.getNumero(), ligne.getNom(), ligne.isActif(),
                    ligne.getFrequenceTheoriqueMin(),
                    ligne.getStations().stream().map(item -> item.getStation().getId()).toList());
        }
    }

    public record StationRequest(
            @NotBlank @Size(max = 150) String nom,
            @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @Size(max = 120) String quartier) {
    }

    public record StationResponse(Long id, String nom, Double latitude, Double longitude, String quartier) {
        public static StationResponse from(Station station) {
            return new StationResponse(station.getId(), station.getNom(), station.getLatitude(),
                    station.getLongitude(), station.getQuartier());
        }
    }

    public record StationOrder(@NotNull Long stationId, @NotNull @PositiveOrZero Integer ordre) {
    }

    public record BusRequest(
            @NotBlank @Size(max = 40) String immatriculation,
            @NotNull @Positive Integer capacite,
            @NotNull @PositiveOrZero Integer nbPassagers,
            boolean complet,
            @NotNull Long ligneId) {
    }

    public record BusResponse(Long id, String immatriculation, Integer capacite, Integer nbPassagers,
                              boolean complet, Double latitude, Double longitude, Double vitesseKmh,
                              Long ligneId, String ligneNumero, OffsetDateTime derniereMiseAJour) {
        public static BusResponse from(Bus bus) {
            Ligne ligne = bus.getLigne();
            return new BusResponse(bus.getId(), bus.getImmatriculation(), bus.getCapacite(),
                    bus.getNbPassagers(), bus.isComplet(), bus.getLatitude(), bus.getLongitude(),
                    bus.getVitesseKmh(), ligne == null ? null : ligne.getId(),
                    ligne == null ? null : ligne.getNumero(), bus.getDerniereMiseAJour());
        }
    }

    public record HoraireRequest(@NotNull Long ligneId, @NotNull Long stationId,
                                 @NotNull LocalTime heurePassage, @NotNull TypeJour typeJour) {
    }

    public record HoraireResponse(Long id, Long ligneId, Long stationId,
                                  LocalTime heurePassage, TypeJour typeJour) {
        public static HoraireResponse from(HoraireTheorique horaire) {
            return new HoraireResponse(horaire.getId(), horaire.getLigne().getId(),
                    horaire.getStation().getId(), horaire.getHeurePassage(), horaire.getTypeJour());
        }
    }

    public record UtilisateurRequest(
            @NotBlank @Size(max = 150) String nom,
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8, max = 100) String motDePasse,
            @NotNull RoleUtilisateur role,
            @Size(max = 30) String telephone,
            Long busId) {
    }

    public record UtilisateurUpdateRequest(
            @NotBlank @Size(max = 150) String nom,
            @Email @NotBlank String email,
            @Size(min = 8, max = 100) String motDePasse,
            @NotNull RoleUtilisateur role,
            @Size(max = 30) String telephone,
            Long busId) {
    }

    public record UtilisateurResponse(Long id, String nom, String email, String role, String telephone,
                                      Long busId, String immatriculationBus) {
        public static UtilisateurResponse from(Utilisateur utilisateur) {
            String role = com.smarttransport.security.UtilisateurDetailsService.roleOf(utilisateur);
            String telephone = utilisateur instanceof Chauffeur chauffeur ? chauffeur.getTelephone() : null;
            Bus bus = utilisateur instanceof Chauffeur chauffeur ? chauffeur.getBus() : null;
            return new UtilisateurResponse(utilisateur.getId(), utilisateur.getNom(), utilisateur.getEmail(),
                    role, telephone, bus == null ? null : bus.getId(),
                    bus == null ? null : bus.getImmatriculation());
        }
    }
}
