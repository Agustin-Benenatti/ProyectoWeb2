const express = require('express');
const router = express.Router();
const enfermeriaController = require('../controllers/enfermeriaController');
const { soloRol } = require('../middlewares/auth');

// Todo el módulo de enfermería es exclusivo de enfermeros y administradores
// (el control de rol también está en la interfaz; acá se exige en el servidor).
router.use(soloRol('admin', 'enfermero'));

// 1. Mostrar la tabla principal
router.get('/', enfermeriaController.mostrarPanelEnfermeria);

// 2. Mostrar el formulario de evaluación (GET)
router.get('/evaluar/:id_internacion', enfermeriaController.mostrarFormularioEvaluacion);

// 3. RECIBIR y GUARDAR los datos del formulario (POST) <-- Esta es la que evita el error 404
router.post('/evaluar/:id_internacion', enfermeriaController.guardarEvaluacion);

// 3.b Editar / anular una evaluación existente
router.get('/evaluaciones/:id/editar', enfermeriaController.mostrarFormularioEdicionEvaluacion);
router.post('/evaluaciones/:id', enfermeriaController.actualizarEvaluacion);
router.patch('/evaluaciones/:id/anular', enfermeriaController.anularEvaluacion);

// 4. Marcar una indicación médica como realizada
router.post('/indicaciones/:id/realizar', enfermeriaController.marcarIndicacionRealizada);
router.patch('/indicaciones/:id/deshacer', enfermeriaController.deshacerIndicacionRealizada);

module.exports = router;