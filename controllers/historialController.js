const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const Admision = require('../models/AdmisionModels');
const TipoAdmision = require('../models/TipoAdmisionModels');
const Internacion = require('../models/InternacionModels');
const Habitacion = require('../models/HabitacionModels');
const MotivoInternacion = require('../models/MotivoInternacionModels');
const AsignacionCama = require('../models/AsignacionCamaModels');
const Cama = require('../models/CamaModels');
const EvaluacionEnfermeria = require('../models/EvaluacionEnfermeriaModels');
const CuidadoPaciente = require('../models/CuidadosPacienteModels');
const ParteMedico = require('../models/ParteMedicoModels');
const Medico = require('../models/MedicoModels');
const Diagnostico = require('../models/DiagnosticoModels');
const Tratamiento = require('../models/TratamientoModels');
const IndicacionEnfermeria = require('../models/IndicacionEnfermeriaModels');
const Enfermero = require('../models/EnfermeroModels');
const TipoEstudio = require('../models/TipoEstudioModels');
const Estudio = require('../models/EstudioModels');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente } = require('../utils/antecedentes');

// Historial global del paciente: todas sus admisiones, internaciones,
// evaluaciones de enfermería y evaluaciones médicas.
const mostrarHistorialPaciente = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [ObraSocial, ContactoEmergencia],
    });

    if (!paciente) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });
    }

    const alergiasPaciente = await obtenerAlergiasPaciente(paciente.id_paciente);
    const { antecedentes, medicamentos, familiares } = await obtenerAntecedentesPaciente(
      paciente.id_paciente
    );

    const admisiones = await Admision.findAll({
      where: { id_paciente: paciente.id_paciente },
      include: [
        { model: TipoAdmision, attributes: ['nombre'] },
        {
          model: Internacion,
          required: false,
          include: [
            { model: Habitacion, attributes: ['nro_habitacion'] },
            { model: MotivoInternacion, attributes: ['nombre_motivo'] },
            {
              model: AsignacionCama,
              include: [{ model: Cama, attributes: ['numero_cama'] }],
            },
          ],
        },
      ],
      order: [['fecha_admision', 'DESC']],
    });

    const internaciones = admisiones.map((a) => a.Internacion).filter(Boolean);
    const idsInternaciones = internaciones.map((i) => i.id_internacion);

    let evaluaciones = [];
    let partes = [];
    let indicaciones = [];
    let estudios = [];

    if (idsInternaciones.length > 0) {
      evaluaciones = await EvaluacionEnfermeria.findAll({
        where: { id_internacion: idsInternaciones },
        include: [{ model: CuidadoPaciente, as: 'Cuidado' }],
        order: [['fecha_evaluacion', 'DESC']],
      });

      partes = await ParteMedico.findAll({
        where: { id_internacion: idsInternaciones },
        include: [Medico, Diagnostico, Tratamiento],
        order: [['fecha', 'DESC']],
      });

      indicaciones = await IndicacionEnfermeria.findAll({
        where: { id_internacion: idsInternaciones },
        include: [Enfermero, { model: ParteMedico, include: [Medico] }],
        order: [['fecha_indicacion', 'DESC']],
      });

      estudios = await Estudio.findAll({
        where: { id_internacion: idsInternaciones },
        include: [TipoEstudio, Medico],
        order: [['fecha_solicitud', 'DESC']],
      });
    }

    const registros = admisiones.map((admision) => {
      const internacion = admision.Internacion || null;
      const idInternacion = internacion ? internacion.id_internacion : null;

      return {
        admision,
        internacion,
        evaluaciones: idInternacion
          ? evaluaciones.filter((e) => e.id_internacion === idInternacion)
          : [],
        partes: idInternacion
          ? partes.filter((p) => p.id_internacion === idInternacion)
          : [],
        indicaciones: idInternacion
          ? indicaciones.filter((i) => i.id_internacion === idInternacion)
          : [],
        estudios: idInternacion
          ? estudios.filter((e) => e.id_internacion === idInternacion)
          : [],
      };
    });

    const mensaje = req.query.fusion
      ? 'Los registros del paciente NN se fusionaron correctamente con este paciente.'
      : req.query.identificado
        ? 'Paciente identificado correctamente.'
        : null;

    res.render('pacientes/historial', {
      mainClass: '',
      paciente,
      registros,
      alergiasPaciente,
      antecedentes,
      medicamentos,
      familiares,
      mensaje,
    });
  } catch (error) {
    console.error('Error al cargar el historial del paciente:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el historial del paciente' });
  }
};

module.exports = {
  mostrarHistorialPaciente,
};
