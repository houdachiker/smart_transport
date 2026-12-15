package com.smarttransport.dto;

import jakarta.validation.constraints.*;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8, max = 100) String motDePasse) {
    }

    public record RegisterRequest(
            @NotBlank @Size(max = 150) String nom,
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8, max = 100) String motDePasse) {
    }

    public record AuthResponse(String token, String type, Long id, String nom, String email, String role) {
    }

    public record MeResponse(Long id, String nom, String email, String role) {
    }
}
