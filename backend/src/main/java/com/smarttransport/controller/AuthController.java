package com.smarttransport.controller;

import com.smarttransport.dto.AuthDtos.*;
import com.smarttransport.model.Utilisateur;
import com.smarttransport.model.Voyageur;
import com.smarttransport.repository.UtilisateurRepository;
import com.smarttransport.security.JwtService;
import com.smarttransport.security.UtilisateurDetailsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (utilisateurRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette adresse e-mail est déjà utilisée");
        }
        Voyageur voyageur = new Voyageur();
        voyageur.setNom(request.nom());
        voyageur.setEmail(email);
        voyageur.setMotDePasseHache(passwordEncoder.encode(request.motDePasse()));
        return createResponse(utilisateurRepository.save(voyageur));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.motDePasse()));
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides");
        }
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides"));
        return createResponse(utilisateur);
    }

    @GetMapping("/me")
    public MeResponse me(Authentication authentication) {
        Utilisateur utilisateur = utilisateurRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        return toMeResponse(utilisateur);
    }

    private AuthResponse createResponse(Utilisateur utilisateur) {
        String role = UtilisateurDetailsService.roleOf(utilisateur);
        return new AuthResponse(jwtService.generateToken(utilisateur, role), "Bearer",
                utilisateur.getId(), utilisateur.getNom(), utilisateur.getEmail(), role);
    }

    private MeResponse toMeResponse(Utilisateur utilisateur) {
        return new MeResponse(utilisateur.getId(), utilisateur.getNom(), utilisateur.getEmail(),
                UtilisateurDetailsService.roleOf(utilisateur));
    }
}
