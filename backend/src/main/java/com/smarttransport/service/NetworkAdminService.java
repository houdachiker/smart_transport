package com.smarttransport.service;

import com.smarttransport.dto.NetworkDtos.*;
import com.smarttransport.model.*;
import com.smarttransport.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NetworkAdminService {
    private final LigneRepository ligneRepository;
    private final StationRepository stationRepository;
    private final LigneStationRepository ligneStationRepository;
    private final BusRepository busRepository;
    private final HoraireTheoriqueRepository horaireRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<LigneResponse> lignes() {
        return ligneRepository.findAll().stream().map(LigneResponse::from).toList();
    }

    @Transactional
    public LigneResponse createLigne(LigneRequest request) {
        if (ligneRepository.findByNumero(request.numero()).isPresent()) {
            throw conflict("Le numéro de ligne existe déjà");
        }
        Ligne ligne = new Ligne();
        apply(ligne, request);
        return LigneResponse.from(ligneRepository.save(ligne));
    }

    @Transactional
    public LigneResponse updateLigne(Long id, LigneRequest request) {
        Ligne ligne = ligne(id);
        ligneRepository.findByNumero(request.numero()).filter(other -> !other.getId().equals(id))
                .ifPresent(other -> { throw conflict("Le numéro de ligne existe déjà"); });
        apply(ligne, request);
        return LigneResponse.from(ligneRepository.save(ligne));
    }

    @Transactional
    public void deleteLigne(Long id) {
        ligneRepository.delete(ligne(id));
    }

    @Transactional
    public void replaceStations(Long ligneId, List<StationOrder> request) {
        Ligne ligne = ligne(ligneId);
        if (request.stream().map(StationOrder::ordre).distinct().count() != request.size()) {
            throw badRequest("Chaque station doit avoir un ordre unique");
        }
        List<LigneStation> associations = request.stream().map(item -> {
            LigneStation association = new LigneStation();
            association.setLigne(ligne);
            association.setStation(station(item.stationId()));
            association.setOrdre(item.ordre());
            return association;
        }).toList();
        ligneStationRepository.deleteAllInBatch(ligneStationRepository.findByLigneIdOrderByOrdre(ligneId));
        ligneStationRepository.flush();
        ligneStationRepository.saveAll(associations);
    }

    @Transactional(readOnly = true)
    public List<StationResponse> stations() {
        return stationRepository.findAll().stream().map(StationResponse::from).toList();
    }

    @Transactional
    public StationResponse createStation(StationRequest request) {
        Station station = new Station();
        apply(station, request);
        return StationResponse.from(stationRepository.save(station));
    }

    @Transactional
    public StationResponse updateStation(Long id, StationRequest request) {
        Station station = station(id);
        apply(station, request);
        return StationResponse.from(stationRepository.save(station));
    }

    @Transactional
    public void deleteStation(Long id) {
        stationRepository.delete(station(id));
    }

    @Transactional(readOnly = true)
    public List<BusResponse> buses() {
        return busRepository.findAll().stream().map(BusResponse::from).toList();
    }

    @Transactional
    public BusResponse createBus(BusRequest request) {
        Bus bus = new Bus();
        apply(bus, request);
        return BusResponse.from(busRepository.save(bus));
    }

    @Transactional
    public BusResponse updateBus(Long id, BusRequest request) {
        Bus bus = bus(id);
        apply(bus, request);
        return BusResponse.from(busRepository.save(bus));
    }

    @Transactional
    public void deleteBus(Long id) {
        busRepository.delete(bus(id));
    }

    @Transactional(readOnly = true)
    public List<HoraireResponse> horaires() {
        return horaireRepository.findAll().stream().map(HoraireResponse::from).toList();
    }

    @Transactional
    public HoraireResponse createHoraire(HoraireRequest request) {
        HoraireTheorique horaire = new HoraireTheorique();
        apply(horaire, request);
        return HoraireResponse.from(horaireRepository.save(horaire));
    }

    @Transactional
    public void deleteHoraire(Long id) {
        horaireRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<UtilisateurResponse> utilisateurs() {
        return utilisateurRepository.findAll().stream().map(UtilisateurResponse::from).toList();
    }

    @Transactional
    public UtilisateurResponse createUtilisateur(UtilisateurRequest request) {
        if (utilisateurRepository.findByEmail(request.email().trim().toLowerCase()).isPresent()) {
            throw conflict("Cette adresse e-mail est déjà utilisée");
        }
        Utilisateur utilisateur = switch (request.role()) {
            case ADMINISTRATEUR -> new Administrateur();
            case GESTIONNAIRE -> new Gestionnaire();
            case CHAUFFEUR -> new Chauffeur();
            case VOYAGEUR -> new Voyageur();
        };
        utilisateur.setNom(request.nom());
        utilisateur.setEmail(request.email().trim().toLowerCase());
        utilisateur.setMotDePasseHache(passwordEncoder.encode(request.motDePasse()));
        applyUserDetails(utilisateur, request.telephone(), request.busId());
        return UtilisateurResponse.from(utilisateurRepository.save(utilisateur));
    }

    @Transactional
    public UtilisateurResponse updateUtilisateur(Long id, UtilisateurUpdateRequest request) {
        Utilisateur utilisateur = utilisateurRepository.findById(id)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        utilisateurRepository.findByEmail(request.email().trim().toLowerCase())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> { throw conflict("Cette adresse e-mail est déjà utilisée"); });
        if (!com.smarttransport.security.UtilisateurDetailsService.roleOf(utilisateur).equals(request.role().name())) {
            throw badRequest("Le type d'un utilisateur ne peut pas être modifié");
        }
        utilisateur.setNom(request.nom().trim());
        utilisateur.setEmail(request.email().trim().toLowerCase());
        if (request.motDePasse() != null && !request.motDePasse().isBlank()) {
            utilisateur.setMotDePasseHache(passwordEncoder.encode(request.motDePasse()));
        }
        applyUserDetails(utilisateur, request.telephone(), request.busId());
        return UtilisateurResponse.from(utilisateurRepository.save(utilisateur));
    }

    @Transactional
    public void deleteUtilisateur(Long id) {
        Utilisateur utilisateur = utilisateurRepository.findById(id)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        if (utilisateur instanceof Chauffeur chauffeur) chauffeur.setBus(null);
        utilisateurRepository.delete(utilisateur);
    }

    private void applyUserDetails(Utilisateur utilisateur, String telephone, Long busId) {
        if (utilisateur instanceof Chauffeur chauffeur) {
            chauffeur.setTelephone(telephone);
            chauffeur.setBus(busId == null ? null : bus(busId));
        } else if (busId != null || telephone != null && !telephone.isBlank()) {
            throw badRequest("Seul un chauffeur peut avoir un téléphone ou un bus affecté");
        }
    }

    private void apply(Ligne ligne, LigneRequest request) {
        ligne.setNumero(request.numero());
        ligne.setNom(request.nom());
        ligne.setActif(request.actif());
        ligne.setFrequenceTheoriqueMin(request.frequenceTheoriqueMin());
    }

    private void apply(Station station, StationRequest request) {
        station.setNom(request.nom());
        station.setLatitude(request.latitude());
        station.setLongitude(request.longitude());
        station.setQuartier(request.quartier());
    }

    private void apply(Bus bus, BusRequest request) {
        if (busRepository.findAll().stream().anyMatch(other -> other.getImmatriculation().equals(request.immatriculation())
                && !other.getId().equals(bus.getId()))) throw conflict("L'immatriculation existe déjà");
        bus.setImmatriculation(request.immatriculation());
        bus.setCapacite(request.capacite());
        bus.setNbPassagers(request.nbPassagers());
        bus.setComplet(request.complet());
        bus.setLigne(ligne(request.ligneId()));
    }

    private void apply(HoraireTheorique horaire, HoraireRequest request) {
        horaire.setLigne(ligne(request.ligneId()));
        horaire.setStation(station(request.stationId()));
        horaire.setHeurePassage(request.heurePassage());
        horaire.setTypeJour(request.typeJour());
    }

    private Ligne ligne(Long id) { return ligneRepository.findById(id).orElseThrow(() -> notFound("Ligne introuvable")); }
    private Station station(Long id) { return stationRepository.findById(id).orElseThrow(() -> notFound("Station introuvable")); }
    private Bus bus(Long id) { return busRepository.findById(id).orElseThrow(() -> notFound("Bus introuvable")); }
    private ResponseStatusException notFound(String message) { return new ResponseStatusException(HttpStatus.NOT_FOUND, message); }
    private ResponseStatusException conflict(String message) { return new ResponseStatusException(HttpStatus.CONFLICT, message); }
    private ResponseStatusException badRequest(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
}
