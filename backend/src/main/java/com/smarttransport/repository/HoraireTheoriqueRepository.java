package com.smarttransport.repository;

import com.smarttransport.model.HoraireTheorique;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HoraireTheoriqueRepository extends JpaRepository<HoraireTheorique, Long> {
    List<HoraireTheorique> findByLigneIdOrderByHeurePassage(Long ligneId);
}
