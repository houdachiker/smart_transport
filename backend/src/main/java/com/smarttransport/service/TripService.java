package com.smarttransport.service;

import com.smarttransport.dto.TripRequest;
import com.smarttransport.model.Line;
import com.smarttransport.model.Stop;
import com.smarttransport.model.Trip;
import com.smarttransport.repository.LineRepository;
import com.smarttransport.repository.StopRepository;
import com.smarttransport.repository.TripRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TripService {

    private final TripRepository tripRepository;
    private final LineRepository lineRepository;
    private final StopRepository stopRepository;

    public List<Trip> findAll() {
        return tripRepository.findAll();
    }

    public Trip registerTrip(TripRequest request) {
        Line line = lineRepository.findById(request.lineId())
                .orElseThrow(() -> new RuntimeException("Line not found with id: " + request.lineId()));

        Stop departureStop = stopRepository.findById(request.departureStopId())
                .orElseThrow(() -> new RuntimeException("Departure stop not found with id: " + request.departureStopId()));

        Stop arrivalStop = stopRepository.findById(request.arrivalStopId())
                .orElseThrow(() -> new RuntimeException("Arrival stop not found with id: " + request.arrivalStopId()));

        Trip trip = Trip.builder()
                .line(line)
                .departureStop(departureStop)
                .arrivalStop(arrivalStop)
                .departureTime(request.departureTime())
                .arrivalTime(request.arrivalTime())
                .passengerCount(request.passengerCount())
                .build();

        return tripRepository.save(trip);
    }
}
