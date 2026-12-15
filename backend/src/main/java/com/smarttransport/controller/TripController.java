package com.smarttransport.controller;

import com.smarttransport.dto.TripRequest;
import com.smarttransport.model.Trip;
import com.smarttransport.service.TripService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    @PostMapping
    public ResponseEntity<Trip> registerTrip(@RequestBody TripRequest request) {
        Trip saved = tripService.registerTrip(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
