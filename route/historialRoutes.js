const express = require('express');
const router = express.Router();
const historialController = require('../controllers/historialController');

// Historial global del paciente (accesible para todos los roles autenticados)
router.get('/paciente/:id', historialController.mostrarHistorialPaciente);

module.exports = router;
