package com.smarttransport.service;

import com.smarttransport.model.Alerte;
import com.smarttransport.model.FrequentationHoraire;
import com.smarttransport.model.Ligne;
import com.smarttransport.model.TypeAlerte;
import com.smarttransport.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class OperationsServiceTest {
    @Mock
    private LigneRepository ligneRepository;
    @Mock
    private PassageRepository passageRepository;
    @Mock
    private AlerteRepository alerteRepository;
    @Mock
    private RecommandationRepository recommandationRepository;
    @Mock
    private FrequentationHoraireRepository frequentationRepository;
    @Mock
    private SumoDatasetService sumoDatasetService;
    @Mock
    private UtilisateurRepository utilisateurRepository;

    @InjectMocks
    private OperationsService operationsService;

    @Test
    void returnsAllHoursAndAveragesOccupancyWithZeroForMissingHours() {
        FrequentationHoraire morningBusOne = hourlyOccupancy(8, 70.0);
        FrequentationHoraire morningBusTwo = hourlyOccupancy(8, 90.0);
        FrequentationHoraire eveningBus = hourlyOccupancy(18, 85.0);
        when(frequentationRepository.findAll())
                .thenReturn(List.of(morningBusOne, morningBusTwo, eveningBus));

        var result = operationsService.remplissageHoraireParHeure();

        assertEquals(24, result.size());
        assertEquals(0, result.get(0).heure());
        assertEquals(23, result.get(23).heure());
        assertEquals(80.0, result.get(8).tauxMoyen());
        assertEquals(85.0, result.get(18).tauxMoyen());
        assertEquals(0.0, result.get(12).tauxMoyen());
    }

    @Test
    void resolvesRegroupementAndPersistsItsStatus() {
        Alerte regroupement = new Alerte();
        regroupement.setType(TypeAlerte.BUNCHING);
        when(alerteRepository.findById(7L)).thenReturn(Optional.of(regroupement));

        operationsService.resoudreRegroupement(7L);

        assertTrue(regroupement.isTraitee());
        verify(alerteRepository).save(regroupement);
    }

    @Test
    void filtersRegroupementsByResolvedStatus() {
        Ligne ligne = new Ligne();
        ligne.setId(3L);
        ligne.setNumero("L50");
        Alerte active = new Alerte();
        active.setType(TypeAlerte.BUNCHING);
        active.setLigne(ligne);
        Alerte resolved = new Alerte();
        resolved.setType(TypeAlerte.BUNCHING);
        resolved.setLigne(ligne);
        resolved.setTraitee(true);
        when(alerteRepository.findByTypeAndDateCreationAfterOrderByDateCreationDesc(
                org.mockito.ArgumentMatchers.eq(TypeAlerte.BUNCHING),
                org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of(active, resolved));

        var result = operationsService.regroupements(java.time.OffsetDateTime.now().minusDays(1), true);

        assertEquals(1, result.size());
        assertTrue(result.get(0).traitee());
    }

    private FrequentationHoraire hourlyOccupancy(int hour, double occupancy) {
        FrequentationHoraire item = new FrequentationHoraire();
        item.setHeureDebut(hour);
        item.setOccupationMoyenne(occupancy);
        return item;
    }
}
