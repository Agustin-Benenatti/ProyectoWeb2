const express = require('express');
const router = express.Router();
const pacienteController = require('../controllers/pacienteController');
const {pacienteValidation} = require('../validators/pacienteValidator');
const validarResultados = require('../middlewares/validarResultados');

// Ruta para mostrar los pacientes
router.get('/', pacienteController.mostrarPacientes);

// Ruta para mostrar el formulario para cargar un paciente
router.get('/crear', pacienteController.mostrarFormularioCrear);

// Ruta que procesa la creacion
router.post('/cargar', pacienteValidation(), validarResultados('pacientes/crear'), pacienteController.crearPaciente);

// Ruta para mostrar formulario de edicion
router.get('/editar/:id', pacienteController.mostrarFormularioEditar);

// Identificación de un paciente NN por DNI
router.get('/:id/identificar', pacienteController.mostrarFormularioIdentificacion);
router.post('/:id/identificar', pacienteController.identificarPaciente);

// Contactos de emergencia
router.get('/:id/contactos', pacienteController.mostrarContactos);
router.post('/:id/contactos', pacienteController.crearContacto);
router.post('/:id/contactos/:idContacto/eliminar', pacienteController.eliminarContacto);

// Ruta que procesa la informacion que se edito
router.put('/editar/:id', pacienteValidation(), validarResultados('pacientes/editar'), pacienteController.editarPaciente);                                                                                                                        

// Ruta para baja logica del paciente
router.patch('/baja/:id', pacienteController.bajaLogica);

module.exports = router;