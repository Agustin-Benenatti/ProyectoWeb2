const express = require('express');
const router = express.Router();
const fichaController = require('../controllers/fichaController');

// Ficha clínica del paciente (datos generales, alergias y antecedentes).
router.get('/paciente/:id', fichaController.mostrarFicha);

// Alergias
router.post('/paciente/:id/alergias', fichaController.agregarAlergia);
router.patch('/paciente/:id/alergias/:idAlergia/baja', fichaController.quitarAlergia);
router.post('/paciente/:id/alergias/sin', fichaController.marcarSinAlergias);

// Antecedentes
router.post('/paciente/:id/antecedentes', fichaController.agregarAntecedente);
router.patch('/paciente/:id/antecedentes/:idAntecedente/baja', fichaController.quitarAntecedente);
router.post('/paciente/:id/antecedentes/sin', fichaController.marcarSinAntecedentes);

// Medicamentos
router.post('/paciente/:id/medicamentos', fichaController.agregarMedicamento);
router.patch('/paciente/:id/medicamentos/:idMedicamento/baja', fichaController.quitarMedicamento);

// Antecedentes familiares
router.post('/paciente/:id/familiares', fichaController.agregarFamiliar);
router.patch('/paciente/:id/familiares/:idFamiliar/baja', fichaController.quitarFamiliar);

module.exports = router;
