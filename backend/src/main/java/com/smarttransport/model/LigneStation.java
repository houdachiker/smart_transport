package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "lignes_stations", uniqueConstraints = {
        @UniqueConstraint(name = "uk_ligne_ordre", columnNames = {"ligne_id", "ordre"}),
        @UniqueConstraint(name = "uk_ligne_station", columnNames = {"ligne_id", "station_id"})
})
@Getter
@Setter
@NoArgsConstructor
public class LigneStation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "ligne_id")
    private Ligne ligne;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "station_id")
    private Station station;
    @Column(nullable = false)
    private Integer ordre;
}
