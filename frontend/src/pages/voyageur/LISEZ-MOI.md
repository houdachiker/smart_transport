# Espace voyageur (CasaBus Smart)

Même design que ta maquette, adaptable téléphone et ordinateur, branché sur les vraies données.

- Téléphone et tablette : carte en haut, panneau du prochain bus, barre d'onglets en bas.
- Ordinateur (900 px et plus) : barre de navigation en bas (comme sur téléphone, plus de menu à gauche),
  grande carte à gauche, panneau du bus à droite, en-tête fin en haut.

## Installation
1. Remplace le contenu de `frontend/src/pages/voyageur/` par ces 3 fichiers :
   EspaceVoyageur.tsx, EspaceVoyageur.css, useDonneesVoyageur.ts
2. `main.tsx` n'a pas besoin de changer :
       import { EspaceVoyageur } from './pages/voyageur/EspaceVoyageur';
       if (auth.role === 'VOYAGEUR') return <EspaceVoyageur auth={auth} onLogout={signOut} />;
3. Relance `npm run dev` (ou reconstruis l'image Docker du frontend).
   Compte de test : voyageur1@casabus.ma / demo1234

## Données utilisées
/api/lignes, /api/stations, /api/eta, /api/bus/positions (+ WebSocket), /api/suivis, /api/notifications.
