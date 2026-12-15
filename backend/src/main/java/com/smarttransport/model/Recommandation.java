package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "recommandations")
@Getter @Setter @NoArgsConstructor
public class Recommandation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne @JoinColumn(name = "bus_id") private Bus bus;
    @Column(name = "tranche_horaire", nullable = false) private String trancheHoraire;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private TypeRecommandation type;
    @Column(nullable = false, length = 1000) private String description;
    @Column(name = "date_creation", nullable = false) private OffsetDateTime dateCreation;
}
