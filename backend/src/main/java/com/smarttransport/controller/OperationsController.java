package com.smarttransport.controller;

import com.smarttransport.dto.OperationsDtos.*;
import com.smarttransport.service.OperationsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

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

    @GetMapping("/frequentation")
    public List<FrequentationResponse> frequentation() { return service.frequentation(); }

    @GetMapping("/recommandations")
    public List<RecommandationResponse> recommandations() { return service.recommandations(); }

    @GetMapping("/recommandations/bus/{busId}")
    public List<RecommandationResponse> recommandationsPourBus(@PathVariable Long busId) {
        return service.recommandationsPourBus(busId);
    }
}
