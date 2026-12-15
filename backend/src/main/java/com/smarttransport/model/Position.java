package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "positions")
@Getter
@Setter
@NoArgsConstructor
public class Position {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "bus_id")
    private Bus bus;
    @Column(nullable = false) private Double latitude;
    @Column(nullable = false) private Double longitude;
    private Double vitesseKmh;
    @Column(nullable = false) private OffsetDateTime horodatage;
}
