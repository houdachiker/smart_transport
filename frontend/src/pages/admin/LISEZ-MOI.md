# Dossier Admin (CasaBus Smart)

Interface administrateur en 6 écrans : Tableau de bord, Carte temps réel, Retards,
Regroupements, Statistiques, Gérer le réseau (lignes, stations, bus).
Elle utilise seulement ce que ton projet a déjà (react, recharts, lucide-react, tailwind)
et tes services existants (`services/network`, `services/operations`, `services/realtime`).

## Installation

1. Copie ce dossier dans `frontend/src/pages/admin/`
   (tu dois avoir `frontend/src/pages/admin/EspaceAdmin.tsx`).

2. Dans `frontend/src/main.tsx`, ajoute l'import avec les autres :

       import { EspaceAdmin } from './pages/admin/EspaceAdmin';

3. Dans la fonction `App`, juste avant le `return <Dashboard ... />`, ajoute :

       if (auth.role === 'ADMINISTRATEUR' || auth.role === 'GESTIONNAIRE')
         return <EspaceAdmin auth={auth} onLogout={signOut} />;

4. (Facultatif) Pour la même police que la maquette, ajoute dans `frontend/index.html`, dans `<head>` :

       <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" />

5. Lance `npm run dev` (ou reconstruis l'image Docker du frontend), puis connecte-toi avec
   `admin@casabus.ma` / `demo1234`.

## Ce qui vient des vraies données
- Carte, flotte, remplissage : positions des bus en direct (`/api/bus/positions` + WebSocket `/ws`).
- Ponctualité, alertes, fréquentation, recommandations : `/api/gestion/...`.
- Lignes, stations, bus : `/api/lignes`, `/api/stations`, `/api/bus` (ajout, modification, suppression).

## Différences avec les captures d'écran
- Pas de nom de chauffeur : le serveur ne renvoie pas cette information.
- « Retard moyen » est remplacé par « Remplissage moyen » (pas de durée de retard côté serveur).
- Pas de bouton « Restaurer les données d'exemple » : aucune route correspondante.
- Le gestionnaire voit tout, mais seul l'administrateur peut ajouter, modifier ou supprimer dans « Gérer le réseau ».
