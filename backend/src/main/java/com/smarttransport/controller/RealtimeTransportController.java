package com.smarttransport.controller;

import com.smarttransport.dto.PositionDtos.*;
import com.smarttransport.dto.OperationsDtos.RecommandationResponse;
import com.smarttransport.service.OperationsService;
import com.smarttransport.service.RealtimeTransportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.time.OffsetDateTime;

@RestController
@RequiredArgsConstructor
public class RealtimeTransportController {
    private final RealtimeTransportService service;
    private final OperationsService operationsService;

    @GetMapping("/api/bus/positions")
    public List<BusPosition> positions() {
        return service.currentPositions();
    }

    @GetMapping("/api/chauffeur/bus")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public BusPosition busAffecte() {
        return service.currentDriverPosition();
    }

    @GetMapping("/api/chauffeur/historique")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public List<DriverPositionHistory> historique(@RequestParam OffsetDateTime depuis) {
        return service.driverPositionHistory(depuis);
    }

    @PostMapping("/api/chauffeur/position")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public BusPosition updatePosition(@Valid @RequestBody PositionRequest request) {
        return service.updatePosition(request);
    }

    @PostMapping("/api/chauffeur/bus-complet")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public BusPosition updateFullStatus(@RequestParam Long busId, @RequestParam boolean complet) {
        return service.setFullStatus(busId, complet);
    }

    @GetMapping("/api/chauffeur/recommandations")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public List<RecommandationResponse> recommandations() {
        return operationsService.recommandationsPourChauffeur();
    }
}
