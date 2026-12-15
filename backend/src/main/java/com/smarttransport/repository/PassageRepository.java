package com.smarttransport.repository;

import com.smarttransport.model.Passage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.OffsetDateTime;
import java.util.List;

public interface PassageRepository extends JpaRepository<Passage, Long> {
    List<Passage> findByHeureReelleBetween(OffsetDateTime start, OffsetDateTime end);
}
