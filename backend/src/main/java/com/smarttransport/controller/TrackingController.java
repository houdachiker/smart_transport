package com.smarttransport.controller;

import com.smarttransport.dto.TrackingDtos.*;
import com.smarttransport.service.TrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@PreAuthorize("hasRole('VOYAGEUR')")
public class TrackingController {
    private final TrackingService service;

    @PostMapping("/suivis")
    @ResponseStatus(HttpStatus.CREATED)
    public SuiviResponse create(@Valid @RequestBody SuiviRequest request, Authentication authentication) {
        return service.create(authentication.getName(), request);
    }

    @GetMapping("/suivis")
    public List<SuiviResponse> active(Authentication authentication) {
        return service.active(authentication.getName());
    }

    @PatchMapping("/suivis/{id}/desactiver")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id, Authentication authentication) {
        service.deactivate(authentication.getName(), id);
    }

    @GetMapping("/notifications")
    public List<NotificationResponse> notifications(Authentication authentication) {
        return service.notifications(authentication.getName());
    }

    @PatchMapping("/notifications/{id}/lue")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable Long id, Authentication authentication) {
        service.markRead(authentication.getName(), id);
    }
}
