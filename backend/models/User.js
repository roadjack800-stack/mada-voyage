const db = require('../config/db');

class User {
    static async findByEmail(email) {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static async create(nom, email, motDePasseHash, role = 'client') {
        const [result] = await db.query(
            'INSERT INTO users (nom, email, mot_de_passe, role) VALUES (?, ?, ?, ?)',
            [nom, email, motDePasseHash, role]
        );
        return result.insertId;
    }

    static async findById(id) {
        const [rows] = await db.query('SELECT id, nom, email, role FROM users WHERE id = ?', [id]);
        return rows[0];
    }

    static async getAll() {
        const [rows] = await db.query('SELECT id, nom, email, role, created_at FROM users');
        return rows;
    }

    static async updateRole(id, role) {
        await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    }
}

module.exports = User;