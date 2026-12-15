package com.smarttransport.repository;

import com.smarttransport.model.Recommandation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RecommandationRepository extends JpaRepository<Recommandation, Long> {
    List<Recommandation> findTop50ByOrderByDateCreationDesc();
    List<Recommandation> findByBusIdOrderByDateCreationDesc(Long busId);
    List<Recommandation> findByBusIdAndDateCreationAfter(Long busId, java.time.OffsetDateTime since);
}
