package com.smarttransport.service;

import com.smarttransport.model.Bus;
import com.smarttransport.model.Ligne;
import com.smarttransport.repository.BusRepository;
import com.smarttransport.repository.LigneRepository;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SumoDatasetService {
    private final ResourceLoader resourceLoader;
    private final BusRepository busRepository;
    private final LigneRepository ligneRepository;

    @Value("${simulation.dataset-path:classpath:/dataset}")
    private String datasetPath;
    @Value("${simulation.dataset-scenario:S2}")
    private String scenario;
    @Value("${simulation.dataset-seed:1}")
    private String seed;

    @Getter
    private final List<GpsPoint> gpsPoints = new ArrayList<>();
    @Getter
    private final List<Arrival> arrivals = new ArrayList<>();
    @Getter
    private final List<Headway> headways = new ArrayList<>();
    @Getter
    private final List<Perturbation> perturbations = new ArrayList<>();

    @PostConstruct
    public void load() {
        loadCsv("gps_L50.csv", gpsPoints, values -> new GpsPoint(
                values.get("bus"), Double.parseDouble(values.get("time")),
                Double.parseDouble(values.get("lat")), Double.parseDouble(values.get("lon")),
                Double.parseDouble(values.get("speed_kmh")), Integer.parseInt(values.get("stopped")),
                values.get("next_stop")));
        loadCsv("arrivals.csv", arrivals, values -> new Arrival(values.get("bus"),
                values.get("stop_name"), Double.parseDouble(values.get("arrival_s")),
                Double.parseDouble(values.get("delay_s"))));
        loadCsv("headways.csv", headways, values -> new Headway(values.get("leading_bus"),
                values.get("trailing_bus"), values.get("stop_name"),
                Double.parseDouble(values.get("headway_s")), Integer.parseInt(values.get("is_bunching")),
                values.get("severity")));
        loadCsv("perturbations.csv", perturbations, values -> new Perturbation(values.get("held_bus"),
                values.get("stop_name"), Double.parseDouble(values.get("extra_s")),
                Integer.parseInt(values.get("bunching_observed"))));
        log.info("Loaded SUMO dataset scenario={} seed={} gps={} arrivals={} headways={} perturbations={}",
                scenario, seed, gpsPoints.size(), arrivals.size(), headways.size(), perturbations.size());
    }

    public Optional<Ligne> datasetLine() {
        return ligneRepository.findByNumero("L50");
    }

    public List<Bus> datasetBuses() {
        return datasetLine().map(line -> busRepository.findByLigneId(line.getId())).orElseGet(List::of);
    }

    public Optional<GpsPoint> pointAt(String datasetBus, double seconds) {
        List<GpsPoint> points = gpsPoints.stream()
                .filter(point -> point.bus().equals(datasetBus))
                .sorted(Comparator.comparingDouble(GpsPoint::time)).toList();
        if (points.isEmpty()) return Optional.empty();
        GpsPoint previous = points.get(0);
        for (GpsPoint next : points) {
            if (next.time() >= seconds) {
                if (next.time() == previous.time()) return Optional.of(next);
                double ratio = Math.max(0, Math.min(1,
                        (seconds - previous.time()) / (next.time() - previous.time())));
                return Optional.of(new GpsPoint(datasetBus, seconds,
                        previous.latitude() + (next.latitude() - previous.latitude()) * ratio,
                        previous.longitude() + (next.longitude() - previous.longitude()) * ratio,
                        previous.speedKmh() + (next.speedKmh() - previous.speedKmh()) * ratio,
                        ratio < .5 ? previous.stopped() : next.stopped(),
                        ratio < .5 ? previous.nextStop() : next.nextStop()));
            }
            previous = next;
        }
        return Optional.of(previous);
    }

    public double durationSeconds() {
        return gpsPoints.stream().mapToDouble(GpsPoint::time).max().orElse(0);
    }

    public record GpsPoint(String bus, double time, double latitude, double longitude,
                           double speedKmh, int stopped, String nextStop) {}
    public record Arrival(String bus, String stopName, double arrivalSeconds, double delaySeconds) {}
    public record Headway(String leadingBus, String trailingBus, String stopName,
                          double headwaySeconds, int bunching, String severity) {}
    public record Perturbation(String heldBus, String stopName, double extraSeconds, int bunchingObserved) {}

    private <T> void loadCsv(String file, List<T> target, CsvMapper<T> mapper) {
        try {
            Resource resource = resourceLoader.getResource(datasetPath + "/" + file);
            if (!resource.exists()) {
                log.warn("SUMO dataset file not found: {}", resource.getDescription());
                return;
            }
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                String header = reader.readLine();
                if (header == null) return;
                String line;
                while ((line = reader.readLine()) != null) {
                    List<String> cells = parseCsv(line);
                    String[] columns = header.split(",", -1);
                    if (cells.size() != columns.length) continue;
                    Map<String, String> values = new HashMap<>();
                    for (int i = 0; i < columns.length; i++) values.put(columns[i].trim(), cells.get(i));
                    boolean scenarioMatches = !values.containsKey("scenario")
                            || scenario.equals(values.get("scenario"));
                    if (scenarioMatches && seed.equals(values.get("seed"))) {
                        target.add(mapper.map(values));
                    }
                }
            }
        } catch (Exception exception) {
            log.error("Unable to load SUMO dataset file {}", file, exception);
        }
    }

    private List<String> parseCsv(String line) {
        List<String> result = new ArrayList<>();
        StringBuilder cell = new StringBuilder();
        boolean quoted = false;
        for (char character : line.toCharArray()) {
            if (character == '"') quoted = !quoted;
            else if (character == ',' && !quoted) {
                result.add(cell.toString().trim());
                cell.setLength(0);
            } else cell.append(character);
        }
        result.add(cell.toString().trim());
        return result;
    }

    @FunctionalInterface
    private interface CsvMapper<T> {
        T map(Map<String, String> values);
    }
}
