const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir les fichiers statiques (CSS, JS, images)
app.use(express.static(path.join(__dirname, '../frontend/public')));

// Servir les vues HTML (pages)
app.use(express.static(path.join(__dirname, '../frontend/views/client')));
app.use('/admin', express.static(path.join(__dirname, '../frontend/views/admin')));

// Routes API
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/reservations', require('./routes/reservationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// Route par défaut : rediriger vers accueil.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/views/client/accueil.html'));
});

// Pour toutes les autres routes non trouvées, renvoyer 404
app.use((req, res) => {
    res.status(404).send('Page non trouvée');
});

app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
});