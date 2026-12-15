package com.smarttransport.repository;

import com.smarttransport.model.Line;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LineRepository extends JpaRepository<Line, Long> {
    boolean existsByName(String name);
}
