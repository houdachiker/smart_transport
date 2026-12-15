package com.smarttransport.repository;

import com.smarttransport.model.LigneStation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LigneStationRepository extends JpaRepository<LigneStation, Long> {
    List<LigneStation> findByLigneIdOrderByOrdre(Long ligneId);
}
