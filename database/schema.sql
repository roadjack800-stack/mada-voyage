-- Création de la base
CREATE DATABASE IF NOT EXISTS voyage_db;
USE voyage_db;

-- Table des utilisateurs (clients et admins)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL, -- hash bcrypt
    role ENUM('client', 'admin') DEFAULT 'client',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des véhicules
CREATE TABLE vehicules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,           -- ex: "Mercedes Sprinter"
    capacite INT NOT NULL,               -- nombre total de sièges
    immatriculation VARCHAR(20) UNIQUE
);

-- Table des trajets
CREATE TABLE trajets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    depart VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    date_depart DATETIME NOT NULL,
    prix_unitaire DECIMAL(10,2) NOT NULL,
    vehicule_id INT NOT NULL,
    duree_estimee VARCHAR(50),            -- ex: "3h30"
    description TEXT,                     -- attraits touristiques de la région
    FOREIGN KEY (vehicule_id) REFERENCES vehicules(id) ON DELETE CASCADE
);

-- Table des sièges (par véhicule)
CREATE TABLE sieges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicule_id INT NOT NULL,
    numero_siege VARCHAR(10) NOT NULL,    -- ex: "A1", "A2", ...
    FOREIGN KEY (vehicule_id) REFERENCES vehicules(id) ON DELETE CASCADE,
    UNIQUE(vehicule_id, numero_siege)
);

-- Table des réservations
CREATE TABLE reservations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    trajet_id INT NOT NULL,
    date_reservation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    statut ENUM('en_attente', 'confirmée', 'annulée') DEFAULT 'en_attente',
    montant_total DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (trajet_id) REFERENCES trajets(id) ON DELETE CASCADE
);

-- Table de liaison réservation - sièges (plusieurs sièges par réservation)
CREATE TABLE reservation_sieges (
    reservation_id INT NOT NULL,
    siege_id INT NOT NULL,
    PRIMARY KEY (reservation_id, siege_id),
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
    FOREIGN KEY (siege_id) REFERENCES sieges(id) ON DELETE CASCADE
);

-- Index pour performances
CREATE INDEX idx_trajets_date ON trajets(date_depart);
CREATE INDEX idx_reservations_user ON reservations(user_id);