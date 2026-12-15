package com.smarttransport.service;

import com.smarttransport.model.Stop;
import com.smarttransport.repository.StopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StopService {

    private final StopRepository stopRepository;

    public List<Stop> findAll() {
        return stopRepository.findAll();
    }

    public Stop findById(Long id) {
        return stopRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Stop not found with id: " + id));
    }

    public Stop save(Stop stop) {
        return stopRepository.save(stop);
    }
}
