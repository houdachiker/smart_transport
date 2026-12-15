package com.smarttransport.security;

import com.smarttransport.model.*;
import com.smarttransport.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UtilisateurDetailsService implements UserDetailsService {
    private final UtilisateurRepository utilisateurRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable"));
        return User.withUsername(utilisateur.getEmail())
                .password(utilisateur.getMotDePasseHache())
                .authorities(new SimpleGrantedAuthority("ROLE_" + roleOf(utilisateur)))
                .build();
    }

    public static String roleOf(Utilisateur utilisateur) {
        if (utilisateur instanceof Administrateur) return "ADMINISTRATEUR";
        if (utilisateur instanceof Gestionnaire) return "GESTIONNAIRE";
        if (utilisateur instanceof Chauffeur) return "CHAUFFEUR";
        return "VOYAGEUR";
    }
}
