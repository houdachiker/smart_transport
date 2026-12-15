package com.smarttransport.controller;

import com.smarttransport.dto.NetworkDtos.*;
import com.smarttransport.service.NetworkAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class NetworkController {
    private final NetworkAdminService service;

    @GetMapping("/api/lignes")
    public List<LigneResponse> lignes() { return service.lignes(); }

    @PostMapping("/api/lignes")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public LigneResponse createLigne(@Valid @RequestBody LigneRequest request) {
        return service.createLigne(request);
    }

    @PutMapping("/api/lignes/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public LigneResponse updateLigne(@PathVariable Long id, @Valid @RequestBody LigneRequest request) {
        return service.updateLigne(id, request);
    }

    @DeleteMapping("/api/lignes/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLigne(@PathVariable Long id) { service.deleteLigne(id); }

    @PutMapping("/api/lignes/{id}/stations")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceStations(@PathVariable Long id, @Valid @RequestBody List<StationOrder> request) {
        service.replaceStations(id, request);
    }

    @GetMapping("/api/stations")
    public List<StationResponse> stations() { return service.stations(); }

    @PostMapping("/api/stations")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public StationResponse createStation(@Valid @RequestBody StationRequest request) {
        return service.createStation(request);
    }

    @PutMapping("/api/stations/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public StationResponse updateStation(@PathVariable Long id, @Valid @RequestBody StationRequest request) {
        return service.updateStation(id, request);
    }

    @DeleteMapping("/api/stations/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStation(@PathVariable Long id) { service.deleteStation(id); }

    @GetMapping("/api/bus")
    public List<BusResponse> buses() { return service.buses(); }

    @PostMapping("/api/bus")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public BusResponse createBus(@Valid @RequestBody BusRequest request) {
        return service.createBus(request);
    }

    @PutMapping("/api/bus/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public BusResponse updateBus(@PathVariable Long id, @Valid @RequestBody BusRequest request) {
        return service.updateBus(id, request);
    }

    @DeleteMapping("/api/bus/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBus(@PathVariable Long id) { service.deleteBus(id); }

    @GetMapping("/api/horaires")
    @PreAuthorize("hasAnyRole('GESTIONNAIRE', 'ADMINISTRATEUR')")
    public List<HoraireResponse> horaires() { return service.horaires(); }

    @PostMapping("/api/horaires")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public HoraireResponse createHoraire(@Valid @RequestBody HoraireRequest request) {
        return service.createHoraire(request);
    }

    @DeleteMapping("/api/horaires/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHoraire(@PathVariable Long id) { service.deleteHoraire(id); }

    @GetMapping("/api/utilisateurs")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public List<UtilisateurResponse> utilisateurs() { return service.utilisateurs(); }

    @PostMapping("/api/utilisateurs")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public UtilisateurResponse createUtilisateur(@Valid @RequestBody UtilisateurRequest request) {
        return service.createUtilisateur(request);
    }

    @PutMapping("/api/utilisateurs/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    public UtilisateurResponse updateUtilisateur(@PathVariable Long id,
                                                  @Valid @RequestBody UtilisateurUpdateRequest request) {
        return service.updateUtilisateur(id, request);
    }

    @DeleteMapping("/api/utilisateurs/{id}")
    @PreAuthorize("hasRole('ADMINISTRATEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUtilisateur(@PathVariable Long id) {
        service.deleteUtilisateur(id);
    }
}
