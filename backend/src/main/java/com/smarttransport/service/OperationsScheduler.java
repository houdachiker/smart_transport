package com.smarttransport.service;

import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;

@Component
@RequiredArgsConstructor
public class OperationsScheduler {
    private final LigneRepository ligneRepository;
    private final BusRepository busRepository;
    private final LigneStationRepository ligneStationRepository;
    private final AlerteRepository alerteRepository;
    private final PassageRepository passageRepository;
    private final StationRepository stationRepository;
    private final RecommandationRepository recommandationRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final OperationsService operationsService;
    private final SimpMessagingTemplate messagingTemplate;
    private final SumoDatasetService sumoDatasetService;

    @Scheduled(fixedDelayString = "${operations.interval-ms:60000}", initialDelayString = "${operations.initial-delay-ms:5000}")
    @Transactional
    public void analyseNetwork() {
        persistDatasetPassagesAndDelays();
        analyseDatasetHeadways();
        for (Ligne ligne : ligneRepository.findAll()) {
            List<Bus> buses = busRepository.findByLigneId(ligne.getId()).stream()
                    .filter(bus -> bus.getLatitude() != null && bus.getLongitude() != null)
                    .sorted(Comparator.comparingInt(this::positionIndex)).toList();
            if (buses.size() < 2) continue;
            for (int i = 0; i < buses.size() - 1; i++) {
                Bus first = buses.get(i);
                Bus second = buses.get(i + 1);
                int gap = Math.abs(positionIndex(second) - positionIndex(first));
                if (gap < Math.max(1, Math.round(ligne.getFrequenceTheoriqueMin() * .4f))) {
                    createAlertIfCooldown(ligne, first, second, TypeAlerte.BUNCHING,
                            "Deux bus sont trop rapprochés.", gapMinutes(first, second));
                }

                if (gap > Math.round(ligne.getFrequenceTheoriqueMin() * 1.6f)) {
                    createAlertIfCooldown(ligne, second, null, TypeAlerte.SERVICE_GAP,
                            "Intervalle de service supérieur à 160 %.", null);
                }
            }
        }
        operationsService.aggregateFrequentation();
        operationsService.generateRecommendations();
    }

    private void analyseDatasetHeadways() {
        Optional<Ligne> line = sumoDatasetService.datasetLine();
        if (line.isEmpty()) return;
        List<Bus> buses = sumoDatasetService.datasetBuses();
        for (SumoDatasetService.Headway headway : sumoDatasetService.getHeadways()) {
            if (headway.bunching() == 0 && !"HIGH".equalsIgnoreCase(headway.severity())) continue;
            Bus bus = parseBusIndex(headway.trailingBus())
                    .filter(index -> index < buses.size())
                    .map(buses::get).orElse(null);
            Bus busPrecedent = parseBusIndex(headway.leadingBus())
                    .filter(index -> index < buses.size())
                    .map(buses::get).orElse(null);
            String message = "Regroupement SUMO détecté à " + headway.stopName()
                    + " (headway " + Math.round(headway.headwaySeconds()) + " s, sévérité "
                    + headway.severity() + ").";
            createAlertIfCooldown(line.get(), bus, busPrecedent, TypeAlerte.BUNCHING,
                    message, headway.headwaySeconds() / 60.0);
        }
        for (SumoDatasetService.Perturbation perturbation : sumoDatasetService.getPerturbations()) {
            Bus bus = parseBusIndex(perturbation.heldBus())
                    .filter(index -> index < buses.size())
                    .map(buses::get).orElse(null);
            String message = "Retenue SUMO de " + Math.round(perturbation.extraSeconds())
                    + " s à " + perturbation.stopName() + " (regroupement observé).";
            createAlertIfCooldown(line.get(), bus, null, TypeAlerte.BUNCHING, message, null);
        }
    }

    private void persistDatasetPassagesAndDelays() {
        Optional<Ligne> line = sumoDatasetService.datasetLine();
        if (line.isEmpty() || sumoDatasetService.getArrivals().isEmpty()) return;
        List<Bus> buses = sumoDatasetService.datasetBuses();
        Map<String, Station> stations = stationRepository.findAll().stream()
                .collect(java.util.stream.Collectors.toMap(Station::getNom, station -> station, (left, right) -> left));
        OffsetDateTime base = OffsetDateTime.now().minusSeconds(Math.round(sumoDatasetService.durationSeconds()));

        for (SumoDatasetService.Arrival arrival : sumoDatasetService.getArrivals()) {
            Optional<Integer> busIndex = parseBusIndex(arrival.bus());
            if (busIndex.isEmpty() || busIndex.get() >= buses.size()) continue;
            Station station = stations.get(arrival.stopName());
            if (station == null) continue;
            Bus bus = buses.get(busIndex.get());
            OffsetDateTime theoretical = base.plusSeconds(Math.round(arrival.arrivalSeconds()));
            if (passageRepository.findAll().stream().anyMatch(item ->
                    item.getBus().getId().equals(bus.getId())
                            && item.getStation().getId().equals(station.getId())
                            && item.getHeureTheorique().equals(theoretical))) continue;

            Passage passage = new Passage();
            passage.setBus(bus);
            passage.setLigne(line.get());
            passage.setStation(station);
            passage.setHeureTheorique(theoretical);
            passage.setHeureReelle(theoretical.plusSeconds(Math.round(arrival.delaySeconds())));
            passage.setRetardMinutes((int) Math.round(arrival.delaySeconds() / 60.0));
            passage.setNbPassagers(bus.getNbPassagers());
            passageRepository.save(passage);

            if (arrival.delaySeconds() >= 180) {
                String message = "Retard SUMO de " + Math.round(arrival.delaySeconds() / 60.0)
                        + " min à " + arrival.stopName() + ".";
                createAlertIfCooldown(line.get(), bus, null, TypeAlerte.RETARD, message, null);
            }
        }
    }

    private Optional<Integer> parseBusIndex(String value) {
        try {
            return Optional.of(Integer.parseInt(value));
        } catch (NumberFormatException exception) {
            return Optional.empty();
        }
    }

    private int positionIndex(Bus bus) {
        if (bus.getLigne() == null) return 0;
        return ligneStationRepository.findByLigneIdOrderByOrdre(bus.getLigne().getId()).stream()
                .min(Comparator.comparingDouble(item -> distance(bus, item.getStation())))
                .map(LigneStation::getOrdre).orElse(0);
    }

    private double distance(Bus bus, Station station) {
        double latitude = bus.getLatitude() - station.getLatitude();
        double longitude = bus.getLongitude() - station.getLongitude();
        return latitude * latitude + longitude * longitude;
    }

    private void createAlertIfCooldown(Ligne ligne, Bus bus, Bus busSecond,
                                       TypeAlerte type, String message, Double ecartMinutes) {
        if (type == TypeAlerte.BUNCHING) {
            Long busId = bus == null ? null : bus.getId();
            Long busSecondId = busSecond == null ? null : busSecond.getId();
            boolean dejaOuvert = alerteRepository.findByLigneIdAndTypeAndTraiteeFalse(
                            ligne.getId(), TypeAlerte.BUNCHING)
                    .stream()
                    .anyMatch(alerte -> memePaire(
                            alerte.getBus() == null ? null : alerte.getBus().getId(),
                            alerte.getBusSecond() == null ? null : alerte.getBusSecond().getId(),
                            busId, busSecondId));
            if (dejaOuvert) return;
        } else if (!alerteRepository.findByLigneIdAndTypeAndBusIdAndDateCreationAfter(
                ligne.getId(), type, bus == null ? null : bus.getId(),
                OffsetDateTime.now().minusMinutes(10)).isEmpty()) {
            return;
        }
        Alerte alert = new Alerte();
        alert.setType(type);
        alert.setLigne(ligne);
        alert.setBus(bus);
        alert.setBusSecond(busSecond);
        alert.setEcartMinutes(ecartMinutes);
        alert.setMessage(message);
        alert.setDateCreation(OffsetDateTime.now());
        alert.setTraitee(false);
        messagingTemplate.convertAndSend("/topic/alertes", message);
        alerteRepository.save(alert);
        if (type == TypeAlerte.BUNCHING && bus != null) {
            createDriverRecommendation(ligne, bus);
        }
    }

    private boolean memePaire(Long premier, Long second, Long autrePremier, Long autreSecond) {
        return (Objects.equals(premier, autrePremier) && Objects.equals(second, autreSecond))
                || (Objects.equals(premier, autreSecond) && Objects.equals(second, autrePremier));
    }

    private Double gapMinutes(Bus first, Bus second) {
        if (first.getLatitude() == null || first.getLongitude() == null
                || second.getLatitude() == null || second.getLongitude() == null) return null;
        double latitude = Math.toRadians(second.getLatitude() - first.getLatitude());
        double longitude = Math.toRadians(second.getLongitude() - first.getLongitude());
        double a = Math.sin(latitude / 2) * Math.sin(latitude / 2)
                + Math.cos(Math.toRadians(first.getLatitude()))
                * Math.cos(Math.toRadians(second.getLatitude()))
                * Math.sin(longitude / 2) * Math.sin(longitude / 2);
        double normalizedA = Math.min(1.0, Math.max(0.0, a));
        double distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(normalizedA), Math.sqrt(1 - normalizedA));
        double vitesseKmh = (Optional.ofNullable(first.getVitesseKmh()).orElse(25.0)
                + Optional.ofNullable(second.getVitesseKmh()).orElse(25.0)) / 2;
        return vitesseKmh <= 0 ? null : distanceKm / vitesseKmh * 60;
    }

    private void createDriverRecommendation(Ligne ligne, Bus trailingBus) {
        OffsetDateTime since = OffsetDateTime.now().minusMinutes(10);
        if (!recommandationRepository.findByBusIdAndDateCreationAfter(trailingBus.getId(), since).isEmpty()) return;
        int attente = ligne.getFrequenceTheoriqueMin() >= 20 ? 10 : 5;
        Recommandation recommendation = new Recommandation();
        recommendation.setLigne(ligne);
        recommendation.setBus(trailingBus);
        recommendation.setTrancheHoraire("Prochaine station");
        recommendation.setType(TypeRecommandation.AJUSTER_HORAIRES);
        recommendation.setDescription("Regroupement détecté avec le bus précédent. Attendez "
                + attente + " minutes à la prochaine station pour rétablir l'intervalle prévu.");
        recommendation.setDateCreation(OffsetDateTime.now());
        recommandationRepository.save(recommendation);

        utilisateurRepository.findAll().stream()
                .filter(Chauffeur.class::isInstance)
                .map(Chauffeur.class::cast)
                .filter(chauffeur -> chauffeur.getBus() != null
                        && chauffeur.getBus().getId().equals(trailingBus.getId()))
                .findFirst()
                .ifPresent(chauffeur -> messagingTemplate.convertAndSendToUser(
                        chauffeur.getEmail(), "/queue/notifications",
                        "Regroupement détecté sur " + trailingBus.getImmatriculation() + ". "
                                + recommendation.getDescription()));
    }
}
