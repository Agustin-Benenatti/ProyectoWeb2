const express = require('express');
const router = express.Router();
const adminPersonalController = require('../controllers/adminPersonalController');

// Listado de médicos, enfermeros y recepcionistas
router.get('/', adminPersonalController.index);

// Alta
router.get('/:tipo/nuevo', adminPersonalController.mostrarFormulario);
router.post('/:tipo', adminPersonalController.crear);

// Edición
router.get('/:tipo/:id/editar', adminPersonalController.mostrarFormulario);
router.put('/:tipo/:id', adminPersonalController.actualizar);

// Baja / reactivación lógica
router.patch('/:tipo/:id/estado', adminPersonalController.cambiarEstado);

module.exports = router;
