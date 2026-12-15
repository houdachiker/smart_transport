package com.smarttransport.service;

import com.smarttransport.dto.EtaResponse;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.ZonedDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EtaService {
    private static final double REFERENCE_SPEED_KMH = 25.0;
    private final LigneRepository ligneRepository;
    private final StationRepository stationRepository;
    private final LigneStationRepository ligneStationRepository;
    private final BusRepository busRepository;
    private final GeoDistanceService geoDistanceService;
    private final TrafficProvider trafficProvider;
    private final Clock clock = Clock.systemUTC();

    @Transactional(readOnly = true)
    public List<EtaResponse> getEtas(Long ligneId, Long stationId) {
        Ligne ligne = ligneRepository.findById(ligneId)
                .orElseThrow(() -> notFound("Ligne introuvable"));
        Station target = stationRepository.findById(stationId)
                .orElseThrow(() -> notFound("Station introuvable"));
        List<LigneStation> route = ligneStationRepository.findByLigneIdOrderByOrdre(ligneId);
        if (route.isEmpty()) {
            throw notFound("La ligne ne possède aucune station");
        }
        int targetIndex = indexOfStation(route, stationId);
        if (targetIndex < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La station n'appartient pas à cette ligne");
        }

        double trafficFactor = trafficProvider.circulationFactor(ZonedDateTime.now(clock));
        return busRepository.findByLigneId(ligneId).stream()
                .filter(bus -> bus.getLatitude() != null && bus.getLongitude() != null)
                .map(bus -> calculateEta(bus, ligne, target, route, targetIndex, trafficFactor))
                .sorted(Comparator.comparingInt(EtaResponse::estimatedArrivalMinutes))
                .toList();
    }

    @Transactional(readOnly = true)
    public EtaResponse getEta(Long stationId) {
        Station station = stationRepository.findById(stationId)
                .orElseThrow(() -> notFound("Station introuvable"));
        LigneStation association = ligneStationRepository.findAll().stream()
                .filter(item -> item.getStation().getId().equals(stationId))
                .findFirst()
                .orElseThrow(() -> notFound("Aucune ligne trouvée pour cette station"));
        return getEtas(association.getLigne().getId(), station.getId()).stream()
                .findFirst()
                .orElseThrow(() -> notFound("Aucun bus disponible pour cette station"));
    }

    private EtaResponse calculateEta(
            Bus bus, Ligne ligne, Station target, List<LigneStation> route,
            int targetIndex, double trafficFactor) {
        int nearestIndex = nearestStationIndex(bus, route);
        double remainingDistance = geoDistanceService.haversineKm(
                bus.getLatitude(), bus.getLongitude(),
                route.get(nearestIndex).getStation().getLatitude(),
                route.get(nearestIndex).getStation().getLongitude());
        int index = nearestIndex;
        while (index != targetIndex) {
            int next = (index + 1) % route.size();
            Station from = route.get(index).getStation();
            Station to = route.get(next).getStation();
            remainingDistance += geoDistanceService.haversineKm(
                    from.getLatitude(), from.getLongitude(), to.getLatitude(), to.getLongitude());
            index = next;
        }

        double trafficAdjustedReference = REFERENCE_SPEED_KMH / trafficFactor;
        double effectiveSpeed = bus.getVitesseKmh() != null && bus.getVitesseKmh() > 5
                ? (trafficAdjustedReference + bus.getVitesseKmh()) / 2
                : trafficAdjustedReference;
        int minutes = Math.max(1, (int) Math.ceil(remainingDistance / effectiveSpeed * 60));
        double confidence = Math.max(0.55, Math.min(0.98,
                0.95 - Math.abs(effectiveSpeed - REFERENCE_SPEED_KMH) / 100));
        return new EtaResponse(target.getId(), target.getNom(), ligne.getId(), ligne.getNumero(),
                bus.getId(), bus.getImmatriculation(), bus.isComplet(),
                minutes, Math.round(confidence * 100) / 100.0);
    }

    private int nearestStationIndex(Bus bus, List<LigneStation> route) {
        int index = 0;
        double minimum = Double.MAX_VALUE;
        for (int i = 0; i < route.size(); i++) {
            Station station = route.get(i).getStation();
            double distance = geoDistanceService.haversineKm(
                    bus.getLatitude(), bus.getLongitude(), station.getLatitude(), station.getLongitude());
            if (distance < minimum) {
                minimum = distance;
                index = i;
            }
        }
        return index;
    }

    private int indexOfStation(List<LigneStation> route, Long stationId) {
        for (int i = 0; i < route.size(); i++) {
            if (route.get(i).getStation().getId().equals(stationId)) return i;
        }
        return -1;
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
