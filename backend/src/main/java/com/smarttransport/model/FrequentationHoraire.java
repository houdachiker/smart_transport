package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "frequentation_horaire")
@Getter
@Setter
@NoArgsConstructor
public class FrequentationHoraire {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "ligne_id")
    private Ligne ligne;
    @ManyToOne
    @JoinColumn(name = "station_id")
    private Station station;
    @Column(name = "heure_debut", nullable = false)
    private Integer heureDebut;
    @Column(name = "nombre_passagers", nullable = false)
    private Integer nombrePassagers;
    @Column(name = "occupation_moyenne")
    private Double occupationMoyenne;
}
