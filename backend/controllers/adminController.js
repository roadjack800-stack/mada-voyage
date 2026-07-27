const User = require('../models/User');
const Vehicule = require('../models/Vehicule');
const Trajet = require('../models/Trajet');
const Reservation = require('../models/Reservation');
const { validationResult } = require('express-validator');

// ========== GESTION DES UTILISATEURS ==========
exports.getUsers = async (req, res) => {
    try {
        const users = await User.getAll();
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (parseInt(id) === req.user.id) {
        return res.status(403).json({ message: 'Vous ne pouvez pas modifier votre propre rôle.' });
    }

    if (!['client', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Rôle invalide.' });
    }

    try {
        await User.updateRole(id, role);
        res.json({ message: 'Rôle mis à jour.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// 🔥 Récupérer l'historique des réservations d'un utilisateur
exports.getUserHistory = async (req, res) => {
    const userId = req.params.id;
    try {
        const db = require('../config/db');
        const [rows] = await db.query(`
            SELECT r.*, 
                   t.depart, t.destination, t.date_depart,
                   GROUP_CONCAT(s.numero_siege SEPARATOR ', ') AS sieges
            FROM reservations r
            JOIN trajets t ON r.trajet_id = t.id
            LEFT JOIN reservation_sieges rs ON r.id = rs.reservation_id
            LEFT JOIN sieges s ON rs.siege_id = s.id
            WHERE r.user_id = ?
            GROUP BY r.id
            ORDER BY r.date_reservation DESC
        `, [userId]);
        res.json(rows);
    } catch (error) {
        console.error('Erreur dans getUserHistory:', error);
        res.status(500).json({ message: 'Erreur serveur' });
    }
};

// ========== GESTION DES VÉHICULES ==========
exports.getVehicules = async (req, res) => {
    try {
        const vehicules = await Vehicule.getAll();
        res.json(vehicules);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.createVehicule = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { nom, capacite, immatriculation } = req.body;
    try {
        const vehiculeId = await Vehicule.create(nom, capacite, immatriculation);
        await Vehicule.genererSieges(vehiculeId, capacite);
        res.status(201).json({ message: 'Véhicule créé avec ses sièges.', vehiculeId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.updateVehicule = async (req, res) => {
    const { id } = req.params;
    const { nom, capacite, immatriculation } = req.body;
    try {
        await Vehicule.update(id, nom, capacite, immatriculation);
        res.json({ message: 'Véhicule mis à jour.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.deleteVehicule = async (req, res) => {
    const { id } = req.params;
    try {
        await Vehicule.delete(id);
        res.json({ message: 'Véhicule supprimé.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// ========== GESTION DES TRAJETS ==========
exports.getTrajetsAdmin = async (req, res) => {
    try {
        const trajets = await Trajet.getAll();
        res.json(trajets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.createTrajet = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description } = req.body;
    try {
        const trajetId = await Trajet.create(
            depart, destination, date_depart, prix_unitaire,
            vehicule_id, duree_estimee, description
        );
        res.status(201).json({ message: 'Trajet créé.', trajetId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.updateTrajet = async (req, res) => {
    const { id } = req.params;
    const { depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description } = req.body;
    try {
        await Trajet.update(id, depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description);
        res.json({ message: 'Trajet mis à jour.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.deleteTrajet = async (req, res) => {
    const { id } = req.params;
    try {
        await Trajet.delete(id);
        res.json({ message: 'Trajet supprimé.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

// ========== DASHBOARD STATS (corrigé) ==========
exports.getDashboardStats = async (req, res) => {
    try {
        const db = require('../config/db');

        // ✅ Compter uniquement les CLIENTS (pas les admins)
        const [usersCount] = await db.query('SELECT COUNT(*) AS total FROM users WHERE role = "client"');

        const [trajetsCount] = await db.query('SELECT COUNT(*) AS total FROM trajets');
        const [reservationsCount] = await db.query('SELECT COUNT(*) AS total FROM reservations');
        const [reservationsConfirm] = await db.query(
            'SELECT COUNT(*) AS total FROM reservations WHERE statut = "confirmée"'
        );

        res.json({
            users: usersCount[0].total,
            trajets: trajetsCount[0].total,
            reservations: reservationsCount[0].total,
            confirmations: reservationsConfirm[0].total
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};