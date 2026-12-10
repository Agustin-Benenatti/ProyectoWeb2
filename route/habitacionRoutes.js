const express = require('express');
const router = express.Router();
const { soloRol } = require('../middlewares/auth');
const {
  obtenerHabitaciones,
  higienizarCama,
  mostrarFormularioNueva,
  crearHabitacion,
  mostrarFormularioEditar,
  actualizarHabitacion,
  darBajaHabitacion,
  crearCama,
  actualizarCama,
  darBajaCama,
} = require('../controllers/habitacionController');

router.get('/', obtenerHabitaciones);

// Higienizar camas: solo administración y enfermería.
router.patch('/:id_cama/higienizar', soloRol('admin', 'enfermero'), higienizarCama);

// CRUD de habitaciones y camas: solo administración.
router.get('/nueva', soloRol('admin'), mostrarFormularioNueva);
router.post('/nueva', soloRol('admin'), crearHabitacion);

router.get('/:id/editar', soloRol('admin'), mostrarFormularioEditar);
router.put('/:id', soloRol('admin'), actualizarHabitacion);
router.patch('/:id/baja', soloRol('admin'), darBajaHabitacion);

router.post('/:id/camas', soloRol('admin'), crearCama);
router.put('/camas/:idCama', soloRol('admin'), actualizarCama);
router.patch('/camas/:idCama/baja', soloRol('admin'), darBajaCama);

module.exports = router;
