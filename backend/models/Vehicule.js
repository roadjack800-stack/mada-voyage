const db = require('../config/db');

class Vehicule {
    static async getAll() {
        const [rows] = await db.query('SELECT * FROM vehicules');
        return rows;
    }

    static async getById(id) {
        const [rows] = await db.query('SELECT * FROM vehicules WHERE id = ?', [id]);
        return rows[0];
    }

    static async create(nom, capacite, immatriculation) {
        const [result] = await db.query(
            'INSERT INTO vehicules (nom, capacite, immatriculation) VALUES (?, ?, ?)',
            [nom, capacite, immatriculation]
        );
        return result.insertId;
    }

    static async update(id, nom, capacite, immatriculation) {
        await db.query(
            'UPDATE vehicules SET nom = ?, capacite = ?, immatriculation = ? WHERE id = ?',
            [nom, capacite, immatriculation, id]
        );
    }

    static async delete(id) {
        await db.query('DELETE FROM vehicules WHERE id = ?', [id]);
    }

    static async getSieges(vehiculeId) {
        const [rows] = await db.query(
            'SELECT * FROM sieges WHERE vehicule_id = ? ORDER BY numero_siege',
            [vehiculeId]
        );
        return rows;
    }

    static async genererSieges(vehiculeId, capacite) {
        const lettres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const sieges = [];
        for (let i = 0; i < capacite; i++) {
            const lettre = lettres[Math.floor(i / 10)];
            const numero = (i % 10) + 1;
            sieges.push([vehiculeId, `${lettre}${numero}`]);
        }
        if (sieges.length > 0) {
            await db.query('INSERT INTO sieges (vehicule_id, numero_siege) VALUES ?', [sieges]);
        }
    }
}

module.exports = Vehicule;