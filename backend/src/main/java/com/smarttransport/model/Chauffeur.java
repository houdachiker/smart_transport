package com.smarttransport.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class Chauffeur extends Utilisateur {
    private String telephone;

    @OneToOne
    @JoinColumn(name = "bus_id")
    private Bus bus;
}
