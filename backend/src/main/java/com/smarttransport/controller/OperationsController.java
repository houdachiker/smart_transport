package com.smarttransport.controller;

import com.smarttransport.dto.OperationsDtos.*;
import com.smarttransport.service.OperationsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/gestion")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('GESTIONNAIRE', 'ADMINISTRATEUR')")
public class OperationsController {
    private final OperationsService service;

    @GetMapping("/ponctualite")
    public List<Punctualite> punctualite() { return service.punctualite(); }

    @GetMapping("/alertes")
    public List<AlerteResponse> alertes() { return service.alertes(); }

    @PatchMapping("/alertes/{id}/traitee")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void traiterAlerte(@PathVariable Long id) { service.traiterAlerte(id); }

    @GetMapping("/regroupements")
    public List<AlerteResponse> regroupements(
            @RequestParam(defaultValue = "24h") String periode,
            @RequestParam(defaultValue = "EN_COURS") StatutRegroupement statut) {
        OffsetDateTime depuis = switch (periode) {
            case "24h" -> OffsetDateTime.now().minusHours(24);
            case "1mois" -> OffsetDateTime.now().minusMonths(1);
            case "1an" -> OffsetDateTime.now().minusYears(1);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Période invalide. Valeurs acceptées : 24h, 1mois, 1an.");
        };
        return service.regroupements(depuis, statut == StatutRegroupement.RESOLUS);
    }

    @PutMapping("/regroupements/{id}/resolu")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resoudreRegroupement(@PathVariable Long id) {
        service.resoudreRegroupement(id);
    }

    @GetMapping("/frequentation")
    public List<FrequentationResponse> frequentation() { return service.frequentation(); }

    @GetMapping("/remplissage-horaire")
    public List<RemplissageHoraireResponse> remplissageHoraireParHeure() {
        return service.remplissageHoraireParHeure();
    }

    @GetMapping("/recommandations")
    public List<RecommandationResponse> recommandations() { return service.recommandations(); }

    @GetMapping("/recommandations/bus/{busId}")
    public List<RecommandationResponse> recommandationsPourBus(@PathVariable Long busId) {
        return service.recommandationsPourBus(busId);
    }

    public enum StatutRegroupement {
        EN_COURS,
        RESOLUS
    }
}
