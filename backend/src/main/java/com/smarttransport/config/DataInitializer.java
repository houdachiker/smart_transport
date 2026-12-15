package com.smarttransport.config;

import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final LigneRepository ligneRepository;
    private final StationRepository stationRepository;
    private final LigneStationRepository ligneStationRepository;
    private final BusRepository busRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void run(String... args) {
        if (ligneRepository.count() > 0) {
            ensureDemoDrivers();
            log.info("Demo network already present, skipping initialization.");
            return;
        }

        JsonNode network = loadSumoNetwork();
        List<Ligne> lignes = new ArrayList<>();
        Map<String, Station> stationsBySourceId = new HashMap<>();
        for (JsonNode lineNode : network.path("lines")) {
                lignes.add(createLigne(
                        lineNode.path("numero").asText(),
                        lineNode.path("nom").asText(),
                        "tram".equalsIgnoreCase(lineNode.path("type").asText()) ? 8 : 12));
                for (JsonNode stopNode : lineNode.path("stops")) {
                    stationsBySourceId.computeIfAbsent(stopNode.path("id").asText(), ignored -> {
                        Station station = new Station();
                        station.setNom(stopNode.path("nom").asText("Arrêt sans nom"));
                        station.setQuartier(station.getNom());
                        station.setLatitude(stopNode.path("latitude").asDouble());
                        station.setLongitude(stopNode.path("longitude").asDouble());
                        return station;
                    });
                }
        }
        lignes = ligneRepository.saveAll(lignes);
        List<Station> stations = stationRepository.saveAll(new ArrayList<>(stationsBySourceId.values()));

        for (int ligneIndex = 0; ligneIndex < lignes.size(); ligneIndex++) {
                LigneStation association = new LigneStation();
                JsonNode lineNode = network.path("lines").get(ligneIndex);
                association.setLigne(lignes.get(ligneIndex));
                JsonNode stopNode = lineNode.path("stops").get(0);
                association.setStation(stationsBySourceId.get(stopNode.path("id").asText()));
                association.setOrdre(0);
                ligneStationRepository.save(association);
                for (int ordre = 1; ordre < lineNode.path("stops").size(); ordre++) {
                    association = new LigneStation();
                    association.setLigne(lignes.get(ligneIndex));
                    stopNode = lineNode.path("stops").get(ordre);
                    association.setStation(stationsBySourceId.get(stopNode.path("id").asText()));
                    association.setOrdre(ordre);
                ligneStationRepository.save(association);
            }
        }

        for (int i = 0; i < 12; i++) {
            Bus bus = new Bus();
            bus.setImmatriculation("CASA-" + String.format("%03d", i + 1));
            bus.setCapacite(80);
            bus.setNbPassagers(10 + (i * 3) % 45);
            bus.setComplet(false);
            JsonNode lineNode = network.path("lines").get(i % lignes.size());
            JsonNode firstStop = lineNode.path("stops").get(0);
            bus.setLatitude(firstStop.path("latitude").asDouble());
            bus.setLongitude(firstStop.path("longitude").asDouble());
            bus.setVitesseKmh(25.0);
            bus.setDerniereMiseAJour(OffsetDateTime.now());
            bus.setLigne(lignes.get(i % lignes.size()));
            busRepository.save(bus);
        }

        createUser("Administrateur Démo", "admin@casabus.ma", "demo1234", Administrateur.class);
        createUser("Gestionnaire Démo", "gestionnaire@casabus.ma", "demo1234", Gestionnaire.class);
        ensureDemoDrivers();
        for (int i = 1; i <= 3; i++) {
            Voyageur voyageur = new Voyageur();
            voyageur.setNom("Voyageur " + i);
            voyageur.setEmail("voyageur" + i + "@casabus.ma");
            voyageur.setMotDePasseHache(passwordEncoder.encode("demo1234"));
            utilisateurRepository.save(voyageur);
        }

        log.info("SUMO network initialized: {} lines, {} stations, 12 buses and 8 users.",
                lignes.size(), stations.size());
    }

    private void ensureDemoDrivers() {
        List<Bus> buses = busRepository.findAll().stream()
                .sorted(java.util.Comparator.comparing(Bus::getId))
                .toList();
        List<Chauffeur> existingDrivers = utilisateurRepository.findAll().stream()
                .filter(Chauffeur.class::isInstance)
                .map(Chauffeur.class::cast)
                .toList();

        existingDrivers.forEach(chauffeur -> chauffeur.setBus(null));
        utilisateurRepository.saveAll(existingDrivers);
        utilisateurRepository.flush();

        for (int index = 0; index < buses.size(); index++) {
            int numero = index + 1;
            String email = "chauffeur" + numero + "@casabus.ma";
            Chauffeur chauffeur = utilisateurRepository.findByEmail(email)
                    .filter(Chauffeur.class::isInstance)
                    .map(Chauffeur.class::cast)
                    .orElseGet(() -> {
                        Chauffeur nouveau = new Chauffeur();
                        nouveau.setNom("Chauffeur " + numero);
                        nouveau.setEmail(email);
                        nouveau.setMotDePasseHache(passwordEncoder.encode("demo1234"));
                        nouveau.setTelephone("+2126000" + String.format("%05d", numero));
                        return nouveau;
                    });
            chauffeur.setBus(buses.get(index));
            utilisateurRepository.save(chauffeur);
        }
        log.info("Demo driver accounts assigned: {} buses / {} chauffeur accounts.",
                buses.size(), buses.size());
    }

    private Ligne createLigne(String numero, String nom, int frequence) {
        Ligne ligne = new Ligne();
        ligne.setNumero(numero);
        ligne.setNom(nom);
        ligne.setFrequenceTheoriqueMin(frequence);
        return ligne;
    }

    private JsonNode loadSumoNetwork() {
        try (var stream = getClass().getResourceAsStream("/sumo-network.json")) {
            if (stream == null) {
                throw new IllegalStateException("SUMO network resource is missing");
            }
            return objectMapper.readTree(stream);
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to load SUMO network resource", exception);
        }
    }

    private <T extends Utilisateur> void createUser(String nom, String email, String password, Class<T> type) {
        try {
            T user = type.getDeclaredConstructor().newInstance();
            user.setNom(nom);
            user.setEmail(email);
            user.setMotDePasseHache(passwordEncoder.encode(password));
            utilisateurRepository.save(user);
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException("Unable to create demo user", exception);
        }
    }
}
