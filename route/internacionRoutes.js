const express = require('express');
const router = express.Router();

const internacionController = require('../controllers/internacionController');
const { soloRol } = require('../middlewares/auth');

// Mostrar panel principal
router.get('/', internacionController.mostrarListaInternacion);

// Mostrar lista de internaciones
router.get('/lista', internacionController.mostrarListaInternacion);

// Mostrar formulario para generar internación
router.get('/generar-internacion/:id_admision', internacionController.mostrarFormularioInternacion);

// Procesar creación de internación
router.post('/crear', internacionController.crearInternacion);

//Ruta para la baja logica de internación
router.get('/:id_internacion/alta', soloRol('admin', 'medico'), internacionController.mostrarFormularioAlta);
router.patch('/:id_internacion/alta', soloRol('admin', 'medico'), internacionController.darAltaInternacion);

// Traslado de cama y cancelación por error de carga
router.get('/:id_internacion/trasladar', internacionController.mostrarFormularioTraslado);
router.patch('/:id_internacion/trasladar', internacionController.trasladarInternacion);
router.get('/:id_internacion/cancelar', internacionController.mostrarFormularioCancelacion);
router.patch('/:id_internacion/cancelar', internacionController.cancelarInternacion);

router.get('/historial/:id_internacion', internacionController.mostrarHistorialEnfermeria);

module.exports = router;