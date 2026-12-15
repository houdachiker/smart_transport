package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "notifications")
@Getter @Setter @NoArgsConstructor
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private TypeNotification type;
    @Column(nullable = false, length = 500) private String message;
    @Column(name = "date_envoi", nullable = false) private OffsetDateTime dateEnvoi;
    @Column(nullable = false) private boolean lue;
    @ManyToOne(optional = false) @JoinColumn(name = "voyageur_id") private Voyageur voyageur;
    @ManyToOne(optional = false) @JoinColumn(name = "suivi_id") private SuiviTrajet suivi;
    @ManyToOne @JoinColumn(name = "ligne_id") private Ligne ligne;
    @ManyToOne @JoinColumn(name = "bus_id") private Bus bus;
}
