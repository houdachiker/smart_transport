package com.smarttransport.service;

import com.smarttransport.dto.PositionDtos.*;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RealtimeTransportService {
    private final BusRepository busRepository;
    private final PositionRepository positionRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public BusPosition updatePosition(PositionRequest request) {
        Bus bus = busRepository.findById(request.busId())
                .orElseThrow(() -> new IllegalArgumentException("Bus introuvable"));
        return persistAndPublish(bus, request.latitude(), request.longitude(), request.vitesseKmh());
    }

    @Transactional
    public BusPosition setFullStatus(Long busId, boolean complet) {
        Bus bus = busRepository.findById(busId)
                .orElseThrow(() -> new IllegalArgumentException("Bus introuvable"));
        bus.setComplet(complet);
        BusPosition position = toPosition(busRepository.save(bus));
        messagingTemplate.convertAndSend("/topic/bus", position);
        return position;
    }

    @Transactional
    public List<BusPosition> currentPositions() {
        return busRepository.findAll().stream().map(this::toPosition).toList();
    }

    @Transactional(readOnly = true)
    public BusPosition currentDriverPosition() {
        Chauffeur chauffeur = currentDriver();
        if (chauffeur.getBus() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun bus n'est affecté à ce chauffeur");
        }
        return toPosition(busRepository.findById(chauffeur.getBus().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bus affecté introuvable")));
    }

    @Transactional(readOnly = true)
    public List<DriverPositionHistory> driverPositionHistory(OffsetDateTime since) {
        Chauffeur chauffeur = currentDriver();
        if (chauffeur.getBus() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun bus n'est affecté à ce chauffeur");
        }
        return positionRepository
                .findTop5000ByBusIdAndHorodatageAfterOrderByHorodatageDesc(chauffeur.getBus().getId(), since)
                .stream()
                .sorted(Comparator.comparing(Position::getHorodatage))
                .map(position -> {
                    Bus bus = position.getBus();
                    Ligne ligne = bus.getLigne();
                    return new DriverPositionHistory(bus.getId(), bus.getImmatriculation(),
                            ligne == null ? null : ligne.getNumero(), position.getLatitude(),
                            position.getLongitude(), position.getVitesseKmh(), position.getHorodatage());
                })
                .toList();
    }

    private Chauffeur currentDriver() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Chauffeur introuvable"));
        if (!(utilisateur instanceof Chauffeur chauffeur)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Chauffeur introuvable");
        }
        return chauffeur;
    }

    private BusPosition persistAndPublish(Bus bus, double latitude, double longitude, double speed) {
        OffsetDateTime now = OffsetDateTime.now();
        bus.setLatitude(latitude);
        bus.setLongitude(longitude);
        bus.setVitesseKmh(speed);
        bus.setDerniereMiseAJour(now);
        bus = busRepository.save(bus);

        Position position = new Position();
        position.setBus(bus);
        position.setLatitude(latitude);
        position.setLongitude(longitude);
        position.setVitesseKmh(speed);
        position.setHorodatage(now);
        positionRepository.save(position);

        BusPosition result = toPosition(bus);
        messagingTemplate.convertAndSend("/topic/bus", result);
        return result;
    }

    private BusPosition toPosition(Bus bus) {
        Ligne ligne = bus.getLigne();
        return new BusPosition(bus.getId(), bus.getImmatriculation(),
                ligne == null ? null : ligne.getId(), ligne == null ? null : ligne.getNumero(),
                bus.getLatitude(), bus.getLongitude(), bus.getVitesseKmh(),
                bus.getNbPassagers(), bus.getCapacite(), bus.isComplet(), bus.getDerniereMiseAJour());
    }
}
