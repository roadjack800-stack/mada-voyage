const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const auth = require('../middleware/auth');

router.get('/trajets', reservationController.getTrajets);
router.get('/trajets/:id', reservationController.getTrajetDetails);

router.post('/reserver',
    auth.verifyToken,
    body('trajetId').isInt().withMessage('ID trajet invalide'),
    body('siegeIds').isArray({ min: 1 }).withMessage('Au moins un siège sélectionné'),
    reservationController.reserver
);

router.get('/historique',
    auth.verifyToken,
    reservationController.getHistorique
);

router.put('/annuler/:id',
    auth.verifyToken,
    reservationController.annulerReservation
);

module.exports = router;