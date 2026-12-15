package com.smarttransport.repository;

import com.smarttransport.model.SuiviTrajet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SuiviTrajetRepository extends JpaRepository<SuiviTrajet, Long> {
    List<SuiviTrajet> findByVoyageurIdAndActifTrue(Long voyageurId);
    List<SuiviTrajet> findByActifTrue();
}
