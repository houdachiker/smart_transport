package com.smarttransport.service;

import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class BusSimulationService {
    private final BusRepository busRepository;
    private final LigneStationRepository ligneStationRepository;
    private final RealtimeTransportService realtimeTransportService;
    private final SumoDatasetService sumoDatasetService;

    @Value("${simulation.enabled:false}")
    private boolean enabled;
    @Value("${simulation.dataset-speed:10}")
    private double datasetSpeed;

    @Scheduled(fixedDelayString = "${simulation.interval-ms:5000}")
    @Transactional
    public void moveBuses() {
        if (!enabled) return;
        if (!sumoDatasetService.getGpsPoints().isEmpty()) {
            replayDataset();
            return;
        }
        for (Bus bus : busRepository.findAll()) {
            List<LigneStation> stations = bus.getLigne() == null
                    ? List.of() : ligneStationRepository.findByLigneIdOrderByOrdre(bus.getLigne().getId());
            if (stations.size() < 2) continue;
            int currentIndex = Math.floorMod((int) (System.currentTimeMillis() / 5000 + bus.getId()), stations.size() - 1);
            Station from = stations.get(currentIndex).getStation();
            Station to = stations.get(currentIndex + 1).getStation();
            double progress = ((System.currentTimeMillis() / 1000 + bus.getId() * 7) % 20) / 20.0;
            double latitude = from.getLatitude() + (to.getLatitude() - from.getLatitude()) * progress;
            double longitude = from.getLongitude() + (to.getLongitude() - from.getLongitude()) * progress;
            double speed = 18 + Math.floorMod((int) (System.currentTimeMillis() / 1000 + bus.getId()), 18);
            int passengers = Math.min(bus.getCapacite(), Math.max(0,
                    25 + Math.floorMod((int) (System.currentTimeMillis() / 30000 + bus.getId() * 11), 55)));
            bus.setNbPassagers(passengers);
            bus.setComplet(passengers >= bus.getCapacite() * 0.9);
            realtimeTransportService.updatePosition(new com.smarttransport.dto.PositionDtos.PositionRequest(
                    bus.getId(), latitude, longitude, speed));
        }
    }

    private void replayDataset() {
        List<Bus> buses = sumoDatasetService.datasetBuses();
        double duration = sumoDatasetService.durationSeconds();
        if (buses.isEmpty() || duration <= 0) return;
        double elapsed = ((System.currentTimeMillis() / 1000.0) * Math.max(.1, datasetSpeed))
                % (duration + 20);
        for (int index = 0; index < buses.size(); index++) {
            String datasetBus = Integer.toString(index);
            sumoDatasetService.pointAt(datasetBus, elapsed).ifPresent(point -> {
                Bus bus = buses.get(Integer.parseInt(datasetBus) % buses.size());
                int passengers = Math.min(bus.getCapacite(),
                        Math.max(0, (int) Math.round(bus.getCapacite() * (point.stopped() == 1 ? .82 : .58))));
                bus.setNbPassagers(passengers);
                bus.setComplet(passengers >= bus.getCapacite() * .9);
                realtimeTransportService.updatePosition(new com.smarttransport.dto.PositionDtos.PositionRequest(
                        bus.getId(), point.latitude(), point.longitude(), point.speedKmh()));
            });
        }
    }
}
