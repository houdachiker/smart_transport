package com.smarttransport.repository;

import com.smarttransport.model.Ligne;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LigneRepository extends JpaRepository<Ligne, Long> {
    Optional<Ligne> findByNumero(String numero);
    List<Ligne> findByActifTrueOrderByNumero();
}
