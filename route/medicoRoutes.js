const express = require('express');
const router = express.Router();
const medicoController = require('../controllers/medicoController');

// Panel con los pacientes pendientes y evaluados por el médico
router.get('/', medicoController.mostrarPanelMedico);

// Formulario de evaluación médica (muestra la evaluación de enfermería)
router.get('/evaluar/:id_internacion', medicoController.mostrarFormularioEvaluacion);

// Guardar la evaluación médica
router.post('/evaluar/:id_internacion', medicoController.guardarEvaluacionMedica);

// Estudios diagnósticos
router.post('/estudios/:id_internacion', medicoController.crearEstudio);
router.post('/estudios/:id_estudio/resultado', medicoController.registrarResultadoEstudio);
router.patch('/estudios/:id/anular', medicoController.anularEstudio);
router.patch('/partes/:id/anular', medicoController.anularParte);
router.patch('/indicaciones/:id/anular', medicoController.anularIndicacion);

module.exports = router;
