package com.smarttransport.repository;

import com.smarttransport.model.Position;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.OffsetDateTime;
import java.util.List;

public interface PositionRepository extends JpaRepository<Position, Long> {
    List<Position> findTop5000ByBusIdAndHorodatageAfterOrderByHorodatageDesc(Long busId, OffsetDateTime since);
}
