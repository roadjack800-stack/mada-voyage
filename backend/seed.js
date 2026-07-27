const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function createAdmin() {
    const email = 'admin@voyage.com';
    const password = 'admin123';
    const hashed = await bcrypt.hash(password, 10);
    await db.query(
        'INSERT INTO users (nom, email, mot_de_passe, role) VALUES (?, ?, ?, ?)',
        ['Administrateur', email, hashed, 'admin']
    );
    console.log('Admin créé avec succès');
    process.exit();
}
createAdmin().catch(console.error);