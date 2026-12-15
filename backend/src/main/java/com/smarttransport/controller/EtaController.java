package com.smarttransport.controller;

import com.smarttransport.dto.EtaResponse;
import com.smarttransport.service.EtaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/eta")
@RequiredArgsConstructor
public class EtaController {

    private final EtaService etaService;

    @GetMapping("/{stopId}")
    public ResponseEntity<EtaResponse> getEta(@PathVariable Long stopId) {
        return ResponseEntity.ok(etaService.getEta(stopId));
    }

    @GetMapping
    public ResponseEntity<List<EtaResponse>> getEtas(
            @RequestParam Long ligneId, @RequestParam Long stationId) {
        return ResponseEntity.ok(etaService.getEtas(ligneId, stationId));
    }
}
