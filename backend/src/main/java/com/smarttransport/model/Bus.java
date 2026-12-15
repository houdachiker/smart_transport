package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "bus")
@Getter
@Setter
@NoArgsConstructor
public class Bus {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private String immatriculation;
    @Column(nullable = false)
    private Integer capacite;
    @Column(name = "nb_passagers", nullable = false)
    private Integer nbPassagers = 0;
    @Column(nullable = false)
    private boolean complet;
    private Double latitude;
    private Double longitude;
    @Column(name = "vitesse_kmh")
    private Double vitesseKmh;
    @Column(name = "derniere_mise_a_jour")
    private OffsetDateTime derniereMiseAJour;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ligne_id")
    private Ligne ligne;
}
