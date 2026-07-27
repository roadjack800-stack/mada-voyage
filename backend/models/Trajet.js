const db = require('../config/db');

class Trajet {
    static async getAll() {
        const [rows] = await db.query(`
            SELECT t.*, v.nom AS vehicule_nom, v.immatriculation
            FROM trajets t
            JOIN vehicules v ON t.vehicule_id = v.id
            ORDER BY t.date_depart
        `);
        return rows;
    }

    static async getById(id) {
        const [rows] = await db.query(`
            SELECT t.*, v.nom AS vehicule_nom, v.immatriculation, v.capacite
            FROM trajets t
            JOIN vehicules v ON t.vehicule_id = v.id
            WHERE t.id = ?
        `, [id]);
        return rows[0];
    }

    static async create(depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description) {
        const [result] = await db.query(
            `INSERT INTO trajets 
            (depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description]
        );
        return result.insertId;
    }

    static async update(id, depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description) {
        await db.query(
            `UPDATE trajets SET 
            depart = ?, destination = ?, date_depart = ?, prix_unitaire = ?, 
            vehicule_id = ?, duree_estimee = ?, description = ?
            WHERE id = ?`,
            [depart, destination, date_depart, prix_unitaire, vehicule_id, duree_estimee, description, id]
        );
    }

    static async delete(id) {
        await db.query('DELETE FROM trajets WHERE id = ?', [id]);
    }

    // Récupérer les sièges disponibles pour un trajet donné
    static async getSiegesDisponibles(trajetId) {
        // On récupère d'abord le trajet pour avoir le véhicule
        const trajet = await this.getById(trajetId);
        if (!trajet) return [];

        // Tous les sièges du véhicule
        const sieges = await Vehicule.getSieges(trajet.vehicule_id);

        // Réservations confirmées pour ce trajet
        const [reservations] = await db.query(`
            SELECT rs.siege_id
            FROM reservations r
            JOIN reservation_sieges rs ON r.id = rs.reservation_id
            WHERE r.trajet_id = ? AND r.statut = 'confirmée'
        `, [trajetId]);
        const siegeIdsReserves = reservations.map(r => r.siege_id);

        // Marquer les sièges disponibles
        return sieges.map(s => ({
            ...s,
            disponible: !siegeIdsReserves.includes(s.id)
        }));
    }
}

module.exports = Trajet;