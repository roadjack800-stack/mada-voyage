const db = require('../config/db');

class Reservation {
    static async create(userId, trajetId, siegeIds, montantTotal) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // Insérer la réservation
            const [result] = await connection.query(
                'INSERT INTO reservations (user_id, trajet_id, montant_total, statut) VALUES (?, ?, ?, ?)',
                [userId, trajetId, montantTotal, 'en_attente']
            );
            const reservationId = result.insertId;

            // Lier les sièges
            if (siegeIds && siegeIds.length > 0) {
                const values = siegeIds.map(siegeId => [reservationId, siegeId]);
                await connection.query(
                    'INSERT INTO reservation_sieges (reservation_id, siege_id) VALUES ?',
                    [values]
                );
            }

            await connection.commit();
            return reservationId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async confirmer(id) {
        await db.query('UPDATE reservations SET statut = "confirmée" WHERE id = ?', [id]);
    }

    static async annuler(id) {
        await db.query('UPDATE reservations SET statut = "annulée" WHERE id = ?', [id]);
    }

    static async getByUser(userId) {
        const [rows] = await db.query(`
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
        return rows;
    }

    static async getById(id) {
        const [rows] = await db.query(`
            SELECT r.*, t.depart, t.destination, t.date_depart, t.prix_unitaire,
                   u.nom AS client_nom, u.email AS client_email
            FROM reservations r
            JOIN trajets t ON r.trajet_id = t.id
            JOIN users u ON r.user_id = u.id
            WHERE r.id = ?
        `, [id]);
        return rows[0];
    }

    static async getAll() {
        const [rows] = await db.query(`
            SELECT r.*, t.depart, t.destination, t.date_depart, u.nom AS client_nom
            FROM reservations r
            JOIN trajets t ON r.trajet_id = t.id
            JOIN users u ON r.user_id = u.id
            ORDER BY r.date_reservation DESC
        `);
        return rows;
    }
}

module.exports = Reservation;