package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalTime;

@Entity
@Table(name = "horaires_theoriques")
@Getter @Setter @NoArgsConstructor
public class HoraireTheorique {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne(optional = false) @JoinColumn(name = "station_id") private Station station;
    @Column(name = "heure_passage", nullable = false) private LocalTime heurePassage;
    @Enumerated(EnumType.STRING) @Column(name = "type_jour", nullable = false) private TypeJour typeJour;
}
