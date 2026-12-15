package com.smarttransport.service;

import com.smarttransport.model.Line;
import com.smarttransport.repository.LineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LineService {

    private final LineRepository lineRepository;

    public List<Line> findAll() {
        return lineRepository.findAll();
    }

    public Line findById(Long id) {
        return lineRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Line not found with id: " + id));
    }

    public Line save(Line line) {
        return lineRepository.save(line);
    }
}
