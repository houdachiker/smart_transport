package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "alertes")
@Getter @Setter @NoArgsConstructor
public class Alerte {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private TypeAlerte type;
    @ManyToOne(optional = false) @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne @JoinColumn(name = "bus_id") private Bus bus;
    @ManyToOne @JoinColumn(name = "bus_second_id") private Bus busSecond;
    @Column(name = "ecart_minutes") private Double ecartMinutes;
    @Column(nullable = false, length = 500) private String message;
    @Column(name = "date_creation", nullable = false) private OffsetDateTime dateCreation;
    @Column(nullable = false) private boolean traitee;
}
