package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "passages")
@Getter @Setter @NoArgsConstructor
public class Passage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "bus_id") private Bus bus;
    @ManyToOne(optional = false) @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne(optional = false) @JoinColumn(name = "station_id") private Station station;
    @Column(name = "heure_theorique", nullable = false) private OffsetDateTime heureTheorique;
    @Column(name = "heure_reelle", nullable = false) private OffsetDateTime heureReelle;
    @Column(name = "retard_minutes", nullable = false) private Integer retardMinutes;
    @Column(name = "nb_passagers", nullable = false) private Integer nbPassagers;
}
