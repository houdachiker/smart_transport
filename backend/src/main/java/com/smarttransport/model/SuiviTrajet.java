package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "suivis_trajet")
@Getter @Setter @NoArgsConstructor
public class SuiviTrajet {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "voyageur_id") private Voyageur voyageur;
    @ManyToOne(optional = false) @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne(optional = false) @JoinColumn(name = "station_montee_id") private Station stationMontee;
    @ManyToOne(optional = false) @JoinColumn(name = "station_destination_id") private Station stationDestination;
    private Double latitudeVoyageur;
    private Double longitudeVoyageur;
    @Column(nullable = false) private boolean actif = true;
    @Column(name = "date_creation", nullable = false) private OffsetDateTime dateCreation;
}
