package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "lignes")
@Getter
@Setter
@NoArgsConstructor
public class Ligne {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private String numero;
    @Column(nullable = false)
    private String nom;
    @Column(nullable = false)
    private boolean actif = true;
    @Column(name = "frequence_theorique_min", nullable = false)
    private Integer frequenceTheoriqueMin = 15;
    @OneToMany(mappedBy = "ligne", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordre ASC")
    private List<LigneStation> stations = new ArrayList<>();
}
