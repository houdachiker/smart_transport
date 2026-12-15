# CasaBus Smart Transport

Plateforme intelligente de supervision et d'information voyageurs pour un réseau de bus à Casablanca. Le projet est construit par phases pour le PFA 5IIR de l'EMSI.

## Phases livrées

### Phase 0

- Socle Spring Boot 3 / Java 17 avec PostgreSQL 16, Flyway, Validation, WebSocket et OpenAPI.
- Socle React 18 / TypeScript / Vite / Tailwind avec interface française responsive.
- Ecran de connexion de démonstration pour les quatre rôles : administrateur, gestionnaire, chauffeur et voyageur.
- Tableau de bord visuel inspiré des codes de CasaBus : bleu nuit, jaune, carte centrale, indicateurs réseau et état du service.
- Docker Compose prêt pour PostgreSQL, backend et frontend.

La connexion de la Phase 0 a été remplacée par une authentification JWT réelle en Phase 2.

## Structure du dépôt

```
smart-transport/
├── backend/          ← API Spring Boot, migrations et domaine
├── frontend/         ← React + Vite + TypeScript
├── data/             ← jeux de données et traces de transport
├── ml/               ← scripts Python optionnels pour l'ETA
├── simulation/       ← scénarios de simulation existants
├── docker-compose.yml
└── README.md
```

## Architecture cible

Le backend suit les couches `controller -> service -> repository`, avec des DTO séparés des entités et une gestion d'erreur centralisée. Les entités métier seront nommées en français (`Utilisateur`, `Ligne`, `Station`, `Bus`, etc.), conformément au diagramme fourni. Le frontend sera organisé par espaces (`voyageur`, `chauffeur`, `gestionnaire`, `administrateur`) autour d'un layout partagé et d'un client API.

Les anciennes classes de prototype (`Line`, `Stop`, `Trip`) sont conservées temporairement pour ne pas perdre le travail existant. Les nouvelles entités françaises sont désormais la source du modèle métier ; les anciens endpoints seront retirés ou adaptés pendant la Phase 3.

## Dépendances principales

### Backend

Java 17, Spring Boot 3.2, Spring Web, Spring Data JPA, PostgreSQL driver, Flyway, Spring Validation, Spring WebSocket, Spring Security, JJWT, springdoc OpenAPI, Lombok et MapStruct.

### Frontend

React 18, TypeScript, Vite, React Router, Tailwind CSS, Axios, TanStack Query, Leaflet/react-leaflet, Recharts, STOMP.js et Lucide React.

### Phase 1

- Modèle JPA français avec héritage `Utilisateur` en `SINGLE_TABLE`.
- Schéma PostgreSQL versionné par Flyway (`V1` baseline, `V2` domaine).
- Repositories Spring Data pour le réseau, les bus, les horaires, les passages, les suivis, les notifications, les alertes et les recommandations.
- Réseau de démonstration issu du scénario SUMO Casablanca : lignes L50, L13, L84 et L9E,
  arrêts et géométries importés depuis `simulation/scenario_base/osm_ptlines.xml`,
  `osm_stops.add.xml` et `osm.net.xml.gz`.
- Les données de simulation sont rejouées depuis le scénario SUMO `S2`, seed `1`.
  Les traces GPS, arrivées, headways et perturbations sont embarquées dans
  `backend/src/main/resources/dataset`. Utiliser `SIMULATION_DATASET_SCENARIO`,
  `SIMULATION_DATASET_SEED` ou `SIMULATION_DATASET_PATH` pour sélectionner un
  autre export compatible.

### Phase 2

- Authentification JWT stateless avec expiration configurable (`JWT_EXPIRATION_MS`).
- Mots de passe hachés avec BCrypt.
- Inscription publique réservée au rôle voyageur.
- Connexion, profil courant (`GET /api/auth/me`) et persistance du token côté frontend.
- Autorisations par rôle pour les espaces gestionnaire, chauffeur, voyageur et administrateur.

### Phase 3

- API d'administration pour les lignes, stations, associations ordonnées ligne-stations, bus, horaires et utilisateurs.
- DTO dédiés et service métier transactionnel ; les entités JPA ne sont pas exposées directement.
- Lectures publiques des lignes, stations et bus ; écritures protégées par `ROLE_ADMINISTRATEUR`.
- Espace administration frontend avec création, affichage et suppression des lignes, stations et bus.

### Phase 4

- WebSocket STOMP sur `/ws` avec publication des positions sur `/topic/bus`.
- Endpoint chauffeur `POST /api/chauffeur/position` et bouton de statut complet/disponible.
- Historique GPS persistant dans `positions`.
- Simulateur activable avec `SIMULATION_ENABLED=true`, 12 bus sur les 4 lignes et mise à jour par défaut toutes les 5 secondes.
- Carte Leaflet OpenStreetMap avec marqueurs temps réel ; rouge pour un bus complet ou presque complet.

### Phase 5

- Calcul ETA le long du parcours ordonné avec la formule de Haversine.
- Vitesse de référence de 25 km/h, combinée à la vitesse instantanée fiable du bus.
- Interface `TrafficProvider` et implémentation `SimulatedTrafficProvider`.
- Facteurs simulés : matin 1,7, midi 1,3, soir 1,8, nuit 1,0, week-end 1,1.
- API `GET /api/eta?ligneId=&stationId=` et affichage des prochains bus dans le tableau de bord.
- Tests unitaires de distance géographique et de facteurs de circulation.

### Phase 6

- Création, consultation et désactivation des suivis personnalisés voyageurs.
- Notifications planifiées toutes les 10 secondes : seuils 10/5 minutes, retard et remplissage supérieur ou égal à 90 %.
- Dédoublonnage persistant par `(suivi, bus, type)`.
- Notifications persistées et diffusées sur `/user/queue/notifications` avec authentification STOMP JWT.
- Interface voyageur « Mon trajet » et centre de notifications.

### Phase 7

- Dashboard gestionnaire avec ponctualité par ligne, alertes actives et recommandations.
- Détection planifiée du bunching et des service gaps avec cooldown de 10 minutes.
- Agrégation horaire de la fréquentation depuis les passages et taux d'occupation.
- Recommandations automatiques : augmenter/réduire la fréquence selon l'occupation.
- Recommandation d'ajustement des horaires lorsque la ponctualité descend sous 80 %.
- API protégée `GET /api/gestion/ponctualite`, `/alertes`, `/frequentation` et `/recommandations`.

### Phase 8

- Gestion homogène des erreurs JSON : `timestamp`, `status`, `message`, `path`.
- Profil de test H2 sans Docker pour les tests de contexte et d'authentification.
- Test d'intégration de l'inscription voyageur et de l'émission JWT.
- Le compose utilise PostgreSQL 16 et les variables de `.env.example`.

## Checklist de démonstration

- [ ] Copier `.env.example` vers `.env`.
- [ ] Démarrer avec `docker compose up --build`.
- [ ] Activer `SIMULATION_ENABLED=true` pour voir les bus bouger.
- [ ] Se connecter avec `admin@casabus.ma`, `gestionnaire@casabus.ma`, `chauffeur1@casabus.ma` ou `voyageur1@casabus.ma`.
- [ ] Utiliser le mot de passe local `demo1234`.
- [ ] Vérifier Swagger sur `http://localhost:8080/swagger-ui.html`.
- [ ] Vérifier la carte temps réel et les notifications avec un compte voyageur.

## Prérequis

| Outil       | Version minimale |
|-------------|-----------------|
| Java (JDK)  | 17+             |
| Node.js     | 18+             |
| Python      | 3.10+           |
| Docker      | 24+             |
| Maven       | 3.9+            |

## Démarrage rapide

### 1. Avec Docker Compose (recommandé)

```bash
copy .env.example .env
docker compose up --build
```

Sous Windows, Docker Desktop doit être ouvert et afficher que le moteur Linux est
en cours d'exécution avant de lancer Compose. Pour activer le simulateur, modifiez
`.env` et remplacez `SIMULATION_ENABLED=false` par `SIMULATION_ENABLED=true`.
Cette ligne est une valeur de configuration et ne doit pas être exécutée seule
dans PowerShell.

- **Backend (API)** : http://localhost:8080
- **Frontend** : http://localhost:5173
- **PostgreSQL** : localhost:5432

### 2. Lancement manuel

#### Backend (Spring Boot)

```bash
cd backend
./mvnw spring-boot:run
```

#### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

#### ML (scripts Python)

```bash
cd ml
pip install -r requirements.txt
python scripts/train_eta.py
```

## Hypothèses

- Le dataset GPS fourni couvre principalement L50. Les autres lignes utilisent
  leurs trajectoires SUMO cartographiques, sans être présentées comme des traces
  GPS observées.
- Le backend et la carte administrateur utilisent le réseau généré dans
`backend/src/main/resources/sumo-network.json` et `frontend/src/pages/admin/sumo-network.json`.
Ces fichiers sont dérivés du scénario SUMO Casablanca et restent compatibles avec ses identifiants
de lignes, d'arrêts et ses trajectoires routières. Les positions temps réel de L50 sont rejouées
depuis `gps_L50.csv`; les indicateurs opérationnels utilisent `arrivals.csv`, `headways.csv`
et `perturbations.csv`.

Après cette migration du réseau, supprimer le volume PostgreSQL de démonstration afin que
l'initialisation recharge les lignes SUMO :

```powershell
docker compose down -v
docker compose up --build -d
```
- La carte Leaflet utilisera OpenStreetMap sans clé API.
- La première version privilégie une architecture monolithique backend/frontend séparés par API REST et WebSocket.

## Comptes de démonstration

Les comptes sont créés au démarrage : `admin@casabus.ma`, `gestionnaire@casabus.ma`, `chauffeur1@casabus.ma` à `chauffeur12@casabus.ma` (un compte par bus simulé) et `voyageur1@casabus.ma` à `voyageur3@casabus.ma`. Mot de passe de démonstration : `demo1234`. Chaque chauffeur est automatiquement affecté au bus de même numéro (`chauffeur1` conduit `CASA-001`, etc.). Ce mot de passe est destiné uniquement au développement local.

## Phases suivantes

1. Modèle JPA français, repositories, migrations et données Casablanca.
2. Authentification JWT, rôles et écrans de connexion réels.
3. CRUD réseau et administration.
4. Positions chauffeur, WebSocket, simulateur et carte Leaflet.
5. ETA et facteur de circulation.
6. Suivis voyageurs et notifications.
7. Retards, bunching, fréquentation et recommandations.
8. Finitions, tests d'intégration et validation Docker complète.

## Licence

MIT
