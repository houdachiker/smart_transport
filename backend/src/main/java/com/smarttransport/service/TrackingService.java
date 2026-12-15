package com.smarttransport.service;

import com.smarttransport.dto.TrackingDtos.*;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import com.smarttransport.security.UtilisateurDetailsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TrackingService {
    private final SuiviTrajetRepository suiviRepository;
    private final NotificationRepository notificationRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final LigneRepository ligneRepository;
    private final StationRepository stationRepository;

    @Transactional
    public SuiviResponse create(String email, SuiviRequest request) {
        Voyageur voyageur = voyageur(email);
        Ligne ligne = ligne(request.ligneId());
        Station pickup = station(request.stationMonteeId());
        Station destination = station(request.stationDestinationId());
        if (pickup.getId().equals(destination.getId())) {
            throw badRequest("Les stations de montée et de destination doivent être différentes");
        }
        SuiviTrajet suivi = new SuiviTrajet();
        suivi.setVoyageur(voyageur);
        suivi.setLigne(ligne);
        suivi.setStationMontee(pickup);
        suivi.setStationDestination(destination);
        suivi.setLatitudeVoyageur(request.latitudeVoyageur());
        suivi.setLongitudeVoyageur(request.longitudeVoyageur());
        suivi.setDateCreation(OffsetDateTime.now());
        return toResponse(suiviRepository.save(suivi));
    }

    @Transactional(readOnly = true)
    public List<SuiviResponse> active(String email) {
        return suiviRepository.findByVoyageurIdAndActifTrue(voyageur(email).getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public void deactivate(String email, Long id) {
        SuiviTrajet suivi = suiviRepository.findById(id)
                .orElseThrow(() -> notFound("Suivi introuvable"));
        if (!suivi.getVoyageur().getEmail().equals(email)) throw forbidden();
        suivi.setActif(false);
        suiviRepository.save(suivi);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> notifications(String email) {
        return notificationRepository.findByVoyageurIdOrderByDateEnvoiDesc(voyageur(email).getId())
                .stream().map(this::toNotification).toList();
    }

    @Transactional
    public void markRead(String email, Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> notFound("Notification introuvable"));
        if (!notification.getVoyageur().getEmail().equals(email)) throw forbidden();
        notification.setLue(true);
        notificationRepository.save(notification);
    }

    private SuiviResponse toResponse(SuiviTrajet suivi) {
        return new SuiviResponse(suivi.getId(), suivi.getLigne().getId(), suivi.getLigne().getNumero(),
                suivi.getStationMontee().getId(), suivi.getStationMontee().getNom(),
                suivi.getStationDestination().getId(), suivi.getStationDestination().getNom(),
                suivi.getLatitudeVoyageur(), suivi.getLongitudeVoyageur(),
                suivi.isActif(), suivi.getDateCreation());
    }

    private NotificationResponse toNotification(Notification notification) {
        return new NotificationResponse(notification.getId(), notification.getType().name(),
                notification.getMessage(), notification.getDateEnvoi(), notification.isLue(),
                notification.getLigne() == null ? null : notification.getLigne().getId(),
                notification.getBus() == null ? null : notification.getBus().getId());
    }

    private Voyageur voyageur(String email) {
        Utilisateur user = utilisateurRepository.findByEmail(email).orElseThrow(() -> notFound("Utilisateur introuvable"));
        if (!(user instanceof Voyageur voyageur)) throw forbidden();
        return voyageur;
    }
    private Ligne ligne(Long id) { return ligneRepository.findById(id).orElseThrow(() -> notFound("Ligne introuvable")); }
    private Station station(Long id) { return stationRepository.findById(id).orElseThrow(() -> notFound("Station introuvable")); }
    private ResponseStatusException notFound(String message) { return new ResponseStatusException(HttpStatus.NOT_FOUND, message); }
    private ResponseStatusException badRequest(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    private ResponseStatusException forbidden() { return new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé"); }
}
