package com.smarttransport.repository;

import com.smarttransport.model.Alerte;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AlerteRepository extends JpaRepository<Alerte, Long> {
    List<Alerte> findByTraiteeFalseOrderByDateCreationDesc();
    List<Alerte> findByLigneIdAndDateCreationAfter(Long ligneId, java.time.OffsetDateTime since);
    List<Alerte> findByLigneIdAndTypeAndBusIdAndDateCreationAfter(Long ligneId, com.smarttransport.model.TypeAlerte type,
                                                                   Long busId, java.time.OffsetDateTime since);
}
