const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');

// Toutes les routes admin nécessitent vérification token + rôle admin
router.use(auth.verifyToken, auth.isAdmin);

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// ========== UTILISATEURS ==========
router.get('/users', adminController.getUsers);
router.put('/users/:id/role',
    body('role').isIn(['client', 'admin']).withMessage('Rôle invalide'),
    adminController.updateUserRole
);

// 🔥 NOUVEAU : Récupérer l'historique des réservations d'un utilisateur
router.get('/users/:id/historique',
    param('id').isInt().withMessage('ID utilisateur invalide'),
    adminController.getUserHistory
);

// ========== VÉHICULES ==========
router.get('/vehicules', adminController.getVehicules);
router.post('/vehicules',
    body('nom').notEmpty().withMessage('Nom requis'),
    body('capacite').isInt({ min: 1 }).withMessage('Capacité positive'),
    body('immatriculation').notEmpty().withMessage('Immatriculation requise'),
    adminController.createVehicule
);
router.put('/vehicules/:id',
    body('nom').notEmpty().withMessage('Nom requis'),
    body('capacite').isInt({ min: 1 }).withMessage('Capacité positive'),
    body('immatriculation').notEmpty().withMessage('Immatriculation requise'),
    adminController.updateVehicule
);
router.delete('/vehicules/:id', adminController.deleteVehicule);

// ========== TRAJETS ==========
router.get('/trajets', adminController.getTrajetsAdmin);
router.post('/trajets',
    body('depart').notEmpty(),
    body('destination').notEmpty(),
    body('date_depart').isISO8601().withMessage('Date invalide'),
    body('prix_unitaire').isFloat({ min: 0 }),
    body('vehicule_id').isInt(),
    adminController.createTrajet
);
router.put('/trajets/:id',
    body('depart').notEmpty(),
    body('destination').notEmpty(),
    body('date_depart').isISO8601(),
    body('prix_unitaire').isFloat({ min: 0 }),
    body('vehicule_id').isInt(),
    adminController.updateTrajet
);
router.delete('/trajets/:id', adminController.deleteTrajet);

module.exports = router;