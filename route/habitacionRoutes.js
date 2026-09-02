const express = require('express');
const router = express.Router();
const { obtenerHabitaciones, higienizarCama } = require('../controllers/habitacionController');

router.get('/', obtenerHabitaciones);

router.patch('/:id_cama/higienizar', higienizarCama);

module.exports = router;