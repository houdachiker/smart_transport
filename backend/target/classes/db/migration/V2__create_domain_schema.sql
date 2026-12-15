CREATE TABLE utilisateurs (
    id BIGSERIAL PRIMARY KEY,
    type_utilisateur VARCHAR(32) NOT NULL,
    nom VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    mot_de_passe_hache VARCHAR(255) NOT NULL,
    telephone VARCHAR(40),
    bus_id BIGINT
);

CREATE TABLE lignes (
    id BIGSERIAL PRIMARY KEY,
    numero VARCHAR(30) NOT NULL UNIQUE,
    nom VARCHAR(150) NOT NULL,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    frequence_theorique_min INTEGER NOT NULL DEFAULT 15 CHECK (frequence_theorique_min > 0)
);

CREATE TABLE stations (
    id BIGSERIAL PRIMARY KEY,
    nom VARCHAR(150) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    quartier VARCHAR(120)
);

CREATE TABLE bus (
    id BIGSERIAL PRIMARY KEY,
    immatriculation VARCHAR(40) NOT NULL UNIQUE,
    capacite INTEGER NOT NULL CHECK (capacite > 0),
    nb_passagers INTEGER NOT NULL DEFAULT 0 CHECK (nb_passagers >= 0),
    complet BOOLEAN NOT NULL DEFAULT FALSE,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    vitesse_kmh DOUBLE PRECISION,
    derniere_mise_a_jour TIMESTAMP WITH TIME ZONE,
    ligne_id BIGINT REFERENCES lignes(id)
);

ALTER TABLE utilisateurs ADD CONSTRAINT fk_chauffeur_bus
    FOREIGN KEY (bus_id) REFERENCES bus(id);

CREATE TABLE lignes_stations (
    id BIGSERIAL PRIMARY KEY,
    ligne_id BIGINT NOT NULL REFERENCES lignes(id) ON DELETE CASCADE,
    station_id BIGINT NOT NULL REFERENCES stations(id),
    ordre INTEGER NOT NULL CHECK (ordre >= 0),
    CONSTRAINT uk_ligne_ordre UNIQUE (ligne_id, ordre),
    CONSTRAINT uk_ligne_station UNIQUE (ligne_id, station_id)
);

CREATE TABLE positions (
    id BIGSERIAL PRIMARY KEY,
    bus_id BIGINT NOT NULL REFERENCES bus(id),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    vitesse_kmh DOUBLE PRECISION,
    horodatage TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE horaires_theoriques (
    id BIGSERIAL PRIMARY KEY,
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    station_id BIGINT NOT NULL REFERENCES stations(id),
    heure_passage TIME NOT NULL,
    type_jour VARCHAR(30) NOT NULL
);

CREATE TABLE passages (
    id BIGSERIAL PRIMARY KEY,
    bus_id BIGINT NOT NULL REFERENCES bus(id),
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    station_id BIGINT NOT NULL REFERENCES stations(id),
    heure_theorique TIMESTAMP WITH TIME ZONE NOT NULL,
    heure_reelle TIMESTAMP WITH TIME ZONE NOT NULL,
    retard_minutes INTEGER NOT NULL,
    nb_passagers INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE suivis_trajet (
    id BIGSERIAL PRIMARY KEY,
    voyageur_id BIGINT NOT NULL REFERENCES utilisateurs(id),
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    station_montee_id BIGINT NOT NULL REFERENCES stations(id),
    station_destination_id BIGINT NOT NULL REFERENCES stations(id),
    latitude_voyageur DOUBLE PRECISION,
    longitude_voyageur DOUBLE PRECISION,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    date_creation TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    message VARCHAR(500) NOT NULL,
    date_envoi TIMESTAMP WITH TIME ZONE NOT NULL,
    lue BOOLEAN NOT NULL DEFAULT FALSE,
    voyageur_id BIGINT NOT NULL REFERENCES utilisateurs(id),
    ligne_id BIGINT REFERENCES lignes(id),
    bus_id BIGINT REFERENCES bus(id)
);

CREATE TABLE alertes (
    id BIGSERIAL PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    bus_id BIGINT REFERENCES bus(id),
    message VARCHAR(500) NOT NULL,
    date_creation TIMESTAMP WITH TIME ZONE NOT NULL,
    traitee BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE recommandations (
    id BIGSERIAL PRIMARY KEY,
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    tranche_horaire VARCHAR(80) NOT NULL,
    type VARCHAR(40) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    date_creation TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE frequentation_horaire (
    id BIGSERIAL PRIMARY KEY,
    ligne_id BIGINT NOT NULL REFERENCES lignes(id),
    station_id BIGINT REFERENCES stations(id),
    heure_debut INTEGER NOT NULL CHECK (heure_debut BETWEEN 0 AND 23),
    nombre_passagers INTEGER NOT NULL DEFAULT 0,
    occupation_moyenne DOUBLE PRECISION
);

CREATE INDEX idx_positions_bus_time ON positions(bus_id, horodatage DESC);
CREATE INDEX idx_passages_ligne_time ON passages(ligne_id, heure_reelle DESC);
CREATE INDEX idx_notifications_voyageur ON notifications(voyageur_id, date_envoi DESC);
