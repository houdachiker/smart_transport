package com.smarttransport.service;

import com.smarttransport.dto.EtaResponse;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class PassengerNotificationScheduler {
    private final SuiviTrajetRepository suiviRepository;
    private final NotificationRepository notificationRepository;
    private final BusRepository busRepository;
    private final EtaService etaService;
    private final SimpMessagingTemplate messagingTemplate;

    @Scheduled(fixedDelayString = "${notifications.interval-ms:10000}")
    @Transactional
    public void processActiveTrackings() {
        for (SuiviTrajet suivi : suiviRepository.findByActifTrue()) {
            List<EtaResponse> etas;
            try {
                etas = etaService.getEtas(suivi.getLigne().getId(), suivi.getStationMontee().getId());
            } catch (RuntimeException ignored) {
                continue;
            }
            if (etas.isEmpty()) continue;
            EtaResponse eta = etas.get(0);
            Bus bus = busRepository.findById(eta.busId()).orElse(null);
            if (bus == null) continue;

            if (eta.estimatedArrivalMinutes() <= 10) {
                publishIfNew(suivi, bus, TypeNotification.DIX_MINUTES,
                        "Le bus " + bus.getImmatriculation() + " arrive dans environ 10 minutes à " + suivi.getStationMontee().getNom());
            }
            if (eta.estimatedArrivalMinutes() <= 5) {
                publishIfNew(suivi, bus, TypeNotification.CINQ_MINUTES,
                        "Le bus " + bus.getImmatriculation() + " arrive dans environ 5 minutes à " + suivi.getStationMontee().getNom());
            }
            if (bus.getVitesseKmh() != null && bus.getVitesseKmh() < 10 && eta.estimatedArrivalMinutes() > 5) {
                publishIfNew(suivi, bus, TypeNotification.RETARD,
                        "Retard détecté pour le bus " + bus.getImmatriculation()
                                + ". Nouvelle arrivée estimée dans " + eta.estimatedArrivalMinutes() + " minutes.");
            }
            if (bus.isComplet() || bus.getNbPassagers() >= bus.getCapacite() * 0.9) {
                publishIfNew(suivi, bus, TypeNotification.BUS_COMPLET,
                        "Le bus " + bus.getImmatriculation() + " est complet ou presque complet. Le prochain bus reste disponible.");
            }
        }
    }

    private void publishIfNew(SuiviTrajet suivi, Bus bus, TypeNotification type, String message) {
        if (notificationRepository.existsBySuiviIdAndBusIdAndType(suivi.getId(), bus.getId(), type)) return;
        Notification notification = new Notification();
        notification.setType(type);
        notification.setMessage(message);
        notification.setDateEnvoi(OffsetDateTime.now());
        notification.setLue(false);
        notification.setVoyageur(suivi.getVoyageur());
        notification.setSuivi(suivi);
        notification.setLigne(suivi.getLigne());
        notification.setBus(bus);
        notification = notificationRepository.save(notification);
        messagingTemplate.convertAndSendToUser(
                suivi.getVoyageur().getEmail(), "/queue/notifications", notification.getMessage());
    }
}
