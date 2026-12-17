package com.smarttransport.dto;

import java.time.OffsetDateTime;

public final class OperationsDtos {
    private OperationsDtos() {
    }

    public record Punctualite(Long ligneId, String numero, long totalPassages,
                              long passagesPonctuels, double tauxPonctualite) {
    }

    public record AlerteResponse(Long id, String type, Long ligneId, String ligneNumero,
                                 Long busId, Long busSecondId, Double ecartMinutes,
                                 String message, OffsetDateTime dateCreation, boolean traitee) {
    }

    public record FrequentationResponse(Long ligneId, String ligneNumero, Integer heure,
                                        long passages, long passagers, double occupationMoyenne) {
    }

    public record RemplissageHoraireResponse(int heure, double tauxMoyen) {
    }

    public record RecommandationResponse(Long id, Long ligneId, String ligneNumero,
                                         String trancheHoraire, String type,
                                         String description, OffsetDateTime dateCreation,
                                         Long busId, String immatriculation) {
    }
}
