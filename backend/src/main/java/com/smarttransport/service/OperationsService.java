package com.smarttransport.service;

import com.smarttransport.dto.OperationsDtos.*;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OperationsService {
    private final LigneRepository ligneRepository;
    private final PassageRepository passageRepository;
    private final AlerteRepository alerteRepository;
    private final RecommandationRepository recommandationRepository;
    private final FrequentationHoraireRepository frequentationRepository;
    private final SumoDatasetService sumoDatasetService;
    private final UtilisateurRepository utilisateurRepository;

    @Transactional(readOnly = true)
    public List<Punctualite> punctualite() {
        if (!sumoDatasetService.getArrivals().isEmpty()) {
            return sumoDatasetService.datasetLine().map(line -> {
                long total = sumoDatasetService.getArrivals().size();
                long onTime = sumoDatasetService.getArrivals().stream()
                        .filter(arrival -> arrival.delaySeconds() <= 180).count();
                return new Punctualite(line.getId(), line.getNumero(), total, onTime,
                        total == 0 ? 100 : Math.round(onTime * 10000.0 / total) / 100.0);
            }).map(List::of).orElseGet(List::of);
        }
        return ligneRepository.findAll().stream().map(ligne -> {
            List<Passage> passages = passageRepository.findAll().stream()
                    .filter(passage -> passage.getLigne().getId().equals(ligne.getId())).toList();
            long total = passages.size();
            long onTime = passages.stream().filter(passage -> passage.getRetardMinutes() <= 3).count();
            return new Punctualite(ligne.getId(), ligne.getNumero(), total, onTime,
                    total == 0 ? 100.0 : Math.round(onTime * 10000.0 / total) / 100.0);
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<AlerteResponse> alertes() {
        return alerteRepository.findByTraiteeFalseOrderByDateCreationDesc().stream()
                .map(this::toAlerte).toList();
    }

    @Transactional
    public void traiterAlerte(Long id) {
        Alerte alerte = alerteRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Alerte introuvable"));
        alerte.setTraitee(true);
        alerteRepository.save(alerte);
    }

    @Transactional(readOnly = true)
    public List<AlerteResponse> regroupements(OffsetDateTime depuis, boolean resolus) {
        return alerteRepository.findByTypeAndDateCreationAfterOrderByDateCreationDesc(TypeAlerte.BUNCHING, depuis)
                .stream()
                .filter(alerte -> alerte.isTraitee() == resolus)
                .map(this::toAlerte)
                .toList();
    }

    @Transactional
    public void resoudreRegroupement(Long id) {
        Alerte alerte = alerteRepository.findById(id)
                .filter(item -> item.getType() == TypeAlerte.BUNCHING)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Regroupement introuvable"));
        alerte.setTraitee(true);
        alerteRepository.save(alerte);
    }

    @Transactional(readOnly = true)
    public List<FrequentationResponse> frequentation() {
        if (!sumoDatasetService.getArrivals().isEmpty()) {
            return sumoDatasetService.datasetLine().map(line ->
                    sumoDatasetService.getArrivals().stream()
                            .collect(Collectors.groupingBy(arrival -> (int) (arrival.arrivalSeconds() / 3600)))
                            .entrySet().stream()
                            .map(entry -> new FrequentationResponse(line.getId(), line.getNumero(),
                                    entry.getKey(), entry.getValue().size(), 0, 0))
                            .sorted(Comparator.comparing(FrequentationResponse::heure))
                            .toList()
            ).orElseGet(List::of);
        }
        return frequentationRepository.findAll().stream()
                .map(item -> new FrequentationResponse(item.getLigne().getId(), item.getLigne().getNumero(),
                        item.getHeureDebut(), 0, item.getNombrePassagers(),
                        item.getOccupationMoyenne() == null ? 0 : item.getOccupationMoyenne()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RemplissageHoraireResponse> remplissageHoraireParHeure() {
        double[] sommes = new double[24];
        int[] nombres = new int[24];
        frequentationRepository.findAll().forEach(item -> {
            Integer heure = item.getHeureDebut();
            Double occupation = item.getOccupationMoyenne();
            if (heure != null && heure >= 0 && heure < 24 && occupation != null) {
                sommes[heure] += occupation;
                nombres[heure]++;
            }
        });

        List<RemplissageHoraireResponse> resultat = new ArrayList<>(24);
        for (int heure = 0; heure < 24; heure++) {
            double moyenne = nombres[heure] == 0 ? 0 : sommes[heure] / nombres[heure];
            resultat.add(new RemplissageHoraireResponse(heure, moyenne));
        }
        return resultat;
    }

    @Transactional(readOnly = true)
    public List<RecommandationResponse> recommandations() {
        return recommandationRepository.findTop50ByOrderByDateCreationDesc().stream()
                .map(this::toRecommandation)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecommandationResponse> recommandationsPourBus(Long busId) {
        return recommandationRepository.findByBusIdOrderByDateCreationDesc(busId).stream()
                .limit(20)
                .map(this::toRecommandation)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RecommandationResponse> recommandationsPourChauffeur() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("Chauffeur introuvable"));
        if (!(utilisateur instanceof Chauffeur chauffeur) || chauffeur.getBus() == null) {
            throw new IllegalStateException("Aucun bus affecté à ce chauffeur");
        }
        return recommandationsPourBus(chauffeur.getBus().getId());
    }

    @Transactional
    public void aggregateFrequentation() {
        OffsetDateTime since = OffsetDateTime.now().minusHours(1);
        List<Passage> passages = passageRepository.findByHeureReelleBetween(since, OffsetDateTime.now());
        Map<String, List<Passage>> groups = passages.stream().collect(Collectors.groupingBy(passage ->
                passage.getLigne().getId() + ":" + passage.getHeureReelle().atZoneSameInstant(ZoneId.of("Africa/Casablanca")).getHour()));
        groups.forEach((key, items) -> {
            Passage first = items.get(0);
            int hour = first.getHeureReelle().atZoneSameInstant(ZoneId.of("Africa/Casablanca")).getHour();
            int passengers = items.stream().mapToInt(Passage::getNbPassagers).sum();
            double occupation = items.stream().mapToDouble(item ->
                    item.getBus().getCapacite() == 0 ? 0 : item.getNbPassagers() * 100.0 / item.getBus().getCapacite())
                    .average().orElse(0);
            FrequentationHoraire item = new FrequentationHoraire();
            item.setLigne(first.getLigne());
            item.setStation(first.getStation());
            item.setHeureDebut(hour);
            item.setNombrePassagers(passengers);
            item.setOccupationMoyenne(occupation);
            frequentationRepository.save(item);
        });
    }

    @Transactional
    public void generateRecommendations() {
        frequentationRepository.findAll().stream()
                .filter(item -> item.getOccupationMoyenne() != null)
                .forEach(item -> {
                    TypeRecommandation type = item.getOccupationMoyenne() > 85
                            ? TypeRecommandation.AUGMENTER_FREQUENCE
                            : item.getOccupationMoyenne() < 25
                            ? TypeRecommandation.REDUIRE_FREQUENCE : null;
                    if (type == null) return;
                    Recommandation recommendation = new Recommandation();
                    recommendation.setLigne(item.getLigne());
                    recommendation.setTrancheHoraire(item.getHeureDebut() + "h");
                    recommendation.setType(type);
                    recommendation.setDescription("Occupation moyenne de " + Math.round(item.getOccupationMoyenne())
                            + " % sur cette tranche horaire.");
                    recommendation.setDateCreation(OffsetDateTime.now());
                    recommandationRepository.save(recommendation);
                });
        punctualite().stream()
                .filter(item -> item.totalPassages() > 0 && item.tauxPonctualite() < 80)
                .forEach(item -> {
                    Recommandation recommendation = new Recommandation();
                    recommendation.setLigne(ligneRepository.findById(item.ligneId()).orElseThrow());
                    recommendation.setTrancheHoraire("Période analysée");
                    recommendation.setType(TypeRecommandation.AJUSTER_HORAIRES);
                    recommendation.setDescription("Ponctualité de " + item.tauxPonctualite()
                            + " %, inférieure au seuil de 80 %.");
                    recommendation.setDateCreation(OffsetDateTime.now());
                    recommandationRepository.save(recommendation);
                });
    }

    private AlerteResponse toAlerte(Alerte item) {
        return new AlerteResponse(item.getId(), item.getType().name(), item.getLigne().getId(),
                item.getLigne().getNumero(), item.getBus() == null ? null : item.getBus().getId(),
                item.getBusSecond() == null ? null : item.getBusSecond().getId(),
                item.getEcartMinutes(),
                item.getMessage(), item.getDateCreation(), item.isTraitee());
    }

    private RecommandationResponse toRecommandation(Recommandation item) {
        return new RecommandationResponse(item.getId(), item.getLigne().getId(),
                item.getLigne().getNumero(), item.getTrancheHoraire(), item.getType().name(),
                item.getDescription(), item.getDateCreation(),
                item.getBus() == null ? null : item.getBus().getId(),
                item.getBus() == null ? null : item.getBus().getImmatriculation());
    }
}
