package com.smarttransport.controller;

import com.smarttransport.dto.PositionDtos.*;
import com.smarttransport.service.RealtimeTransportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RealtimeTransportController {
    private final RealtimeTransportService service;

    @GetMapping("/api/bus/positions")
    public List<BusPosition> positions() {
        return service.currentPositions();
    }

    @GetMapping("/api/chauffeur/mon-bus")
    @PreAuthorize("hasRole('CHAUFFEUR')")
    public BusPosition monBus(Authentication authentication) {
        return service.busOfDriver(authentication.getName());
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
}
