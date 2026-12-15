package com.smarttransport.model;

import jakarta.persistence.Entity;
import jakarta.persistence.OneToMany;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class Voyageur extends Utilisateur {
    @OneToMany(mappedBy = "voyageur")
    private List<SuiviTrajet> suivis = new ArrayList<>();
}
