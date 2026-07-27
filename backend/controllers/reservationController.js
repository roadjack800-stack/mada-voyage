const db = require('../config/db');

exports.getTrajets = async (req, res) => {
    try {
        const [trajets] = await db.query(`
            SELECT t.*, v.nom AS vehicule_nom, v.immatriculation
            FROM trajets t
            JOIN vehicules v ON t.vehicule_id = v.id
            ORDER BY t.date_depart
        `);
        res.json(trajets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.getTrajetDetails = async (req, res) => {
    const { id } = req.params;
    try {
        // Récupérer le trajet
        const [trajets] = await db.query(`
            SELECT t.*, v.nom AS vehicule_nom, v.immatriculation, v.capacite
            FROM trajets t
            JOIN vehicules v ON t.vehicule_id = v.id
            WHERE t.id = ?
        `, [id]);

        if (trajets.length === 0) {
            return res.status(404).json({ message: 'Trajet non trouvé.' });
        }

        const trajet = trajets[0];

        // Récupérer tous les sièges du véhicule
        const [sieges] = await db.query('SELECT * FROM sieges WHERE vehicule_id = ? ORDER BY numero_siege', [trajet.vehicule_id]);

        // Récupérer les sièges réservés pour ce trajet
        const [reservations] = await db.query(`
            SELECT rs.siege_id
            FROM reservations r
            JOIN reservation_sieges rs ON r.id = rs.reservation_id
            WHERE r.trajet_id = ? AND r.statut = 'confirmée'
        `, [id]);
        const siegeIdsReserves = reservations.map(r => r.siege_id);

        // Marquer les sièges disponibles
        const siegesDisponibles = sieges.map(s => ({
            ...s,
            disponible: !siegeIdsReserves.includes(s.id)
        }));

        res.json({ trajet, sieges: siegesDisponibles });
    } catch (error) {
        console.error('Erreur:', error);
        res.status(500).json({ message: 'Erreur serveur : ' + error.message });
    }
};

exports.reserver = async (req, res) => {
    const { trajetId, siegeIds } = req.body;
    const userId = req.user.id;

    try {
        // Vérifier le trajet
        const [trajets] = await db.query('SELECT * FROM trajets WHERE id = ?', [trajetId]);
        if (trajets.length === 0) {
            return res.status(404).json({ message: 'Trajet non trouvé.' });
        }
        const trajet = trajets[0];

        // Vérifier que les sièges sont disponibles
        const [sieges] = await db.query('SELECT * FROM sieges WHERE id IN (?)', [siegeIds]);
        const [reservations] = await db.query(`
            SELECT rs.siege_id
            FROM reservations r
            JOIN reservation_sieges rs ON r.id = rs.reservation_id
            WHERE r.trajet_id = ? AND r.statut = 'confirmée' AND rs.siege_id IN (?)
        `, [trajetId, siegeIds]);

        if (reservations.length > 0) {
            return res.status(400).json({
                message: 'Certains sièges ne sont plus disponibles.',
                nonDisponibles: reservations.map(r => r.siege_id)
            });
        }

        const montantTotal = trajet.prix_unitaire * siegeIds.length;

        // Créer la réservation
        const [result] = await db.query(
            'INSERT INTO reservations (user_id, trajet_id, montant_total, statut) VALUES (?, ?, ?, ?)',
            [userId, trajetId, montantTotal, 'confirmée']
        );
        const reservationId = result.insertId;

        // Lier les sièges
        const values = siegeIds.map(siegeId => [reservationId, siegeId]);
        await db.query('INSERT INTO reservation_sieges (reservation_id, siege_id) VALUES ?', [values]);

        res.status(201).json({
            message: 'Réservation confirmée.',
            reservationId,
            montantTotal
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.getHistorique = async (req, res) => {
    const userId = req.user.id;
    try {
        const [reservations] = await db.query(`
            SELECT r.*, t.depart, t.destination, t.date_depart,
                   GROUP_CONCAT(s.numero_siege SEPARATOR ', ') AS sieges
            FROM reservations r
            JOIN trajets t ON r.trajet_id = t.id
            LEFT JOIN reservation_sieges rs ON r.id = rs.reservation_id
            LEFT JOIN sieges s ON rs.siege_id = s.id
            WHERE r.user_id = ?
            GROUP BY r.id
            ORDER BY r.date_reservation DESC
        `, [userId]);
        res.json(reservations);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};

exports.annulerReservation = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
        const [reservations] = await db.query('SELECT * FROM reservations WHERE id = ?', [id]);
        if (reservations.length === 0) {
            return res.status(404).json({ message: 'Réservation non trouvée.' });
        }
        const reservation = reservations[0];

        if (reservation.user_id !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Accès non autorisé.' });
        }

        await db.query('UPDATE reservations SET statut = "annulée" WHERE id = ?', [id]);
        res.json({ message: 'Réservation annulée.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur serveur.' });
    }
};