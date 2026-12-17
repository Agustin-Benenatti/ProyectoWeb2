const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const Parentesco = require('../models/ParentescoModels');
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
const Usuario = require('../models/UsuarioModels');
const Recepcionista = require('../models/RecepcionistaModels');
const Diagnostico = require('../models/DiagnosticoModels');
const Tratamiento = require('../models/TratamientoModels');
const IndicacionEnfermeria = require('../models/IndicacionEnfermeriaModels');
const Enfermero = require('../models/EnfermeroModels');
const TipoEstudio = require('../models/TipoEstudioModels');
const Estudio = require('../models/EstudioModels');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente } = require('../utils/antecedentes');

// Cantidad de admisiones que se muestran por página en el historial.
const ADMISIONES_POR_PAGINA = 5;

// Historial global del paciente: todas sus admisiones, internaciones,
// evaluaciones de enfermería y evaluaciones médicas.
const mostrarHistorialPaciente = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [ObraSocial, { model: ContactoEmergencia, include: [{ model: Parentesco, as: 'Parentesco' }] }],
    });

    if (!paciente) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });
    }

    const alergiasPaciente = await obtenerAlergiasPaciente(paciente.id_paciente);
    const { antecedentes, medicamentos, familiares } = await obtenerAntecedentesPaciente(
      paciente.id_paciente
    );

    // Paginación por admisiones: ?pag debe ser un entero positivo y se
    // ajusta a la última página si se pide una página fuera de rango.
    const paginaPedida = Number(req.query.pag);
    let pagina = Number.isInteger(paginaPedida) && paginaPedida > 0 ? paginaPedida : 1;

    const opcionesAdmisiones = {
      where: { id_paciente: paciente.id_paciente },
      include: [
        { model: TipoAdmision, attributes: ['nombre'] },
        {
          model: Internacion,
          required: false,
          include: [
            { model: MotivoInternacion, attributes: ['nombre_motivo'] },
            {
              // Quién dio el alta (médico o administrador).
              model: Usuario,
              as: 'UsuarioAlta',
              include: [Medico, Enfermero, Recepcionista],
            },
            {
              model: AsignacionCama,
              include: [{
                model: Cama,
                attributes: ['numero_cama'],
                include: [{ model: Habitacion, as: 'Habitacion', attributes: ['nro_habitacion'] }],
              }],
            },
          ],
        },
      ],
      order: [['fecha_admision', 'DESC']],
      limit: ADMISIONES_POR_PAGINA,
      offset: (pagina - 1) * ADMISIONES_POR_PAGINA,
      // distinct evita que las camas de la internación dupliquen el total.
      distinct: true,
    };

    let { count: totalAdmisiones, rows: admisiones } = await Admision.findAndCountAll(opcionesAdmisiones);

    const totalPaginas = Math.max(1, Math.ceil(totalAdmisiones / ADMISIONES_POR_PAGINA));
    if (pagina > totalPaginas) {
      pagina = totalPaginas;
      opcionesAdmisiones.offset = (pagina - 1) * ADMISIONES_POR_PAGINA;
      admisiones = await Admision.findAll(opcionesAdmisiones);
    }

    const internaciones = admisiones.map((a) => a.Internacion).filter(Boolean);
    const idsInternaciones = internaciones.map((i) => i.id_internacion);

    let evaluaciones = [];
    let partes = [];
    let indicaciones = [];
    let estudios = [];

    if (idsInternaciones.length > 0) {
      evaluaciones = await EvaluacionEnfermeria.findAll({
        where: { id_internacion: idsInternaciones },
        include: [
          { model: CuidadoPaciente, as: 'Cuidado' },
          Enfermero,
          // Quién anuló la evaluación (trazabilidad).
          { model: Usuario, as: 'UsuarioAnulacion', include: [Medico, Enfermero, Recepcionista] },
        ],
        order: [['fecha_evaluacion', 'DESC']],
      });

      partes = await ParteMedico.findAll({
        where: { id_internacion: idsInternaciones },
        include: [Medico, Diagnostico, Tratamiento],
        order: [['fecha', 'DESC']],
      });

      // La internación de cada indicación se deriva de su parte médico
      // (id_parte_medico → parte_medico.id_internacion).
      indicaciones = await IndicacionEnfermeria.findAll({
        include: [
          Enfermero,
          {
            model: ParteMedico,
            where: { id_internacion: idsInternaciones },
            required: true,
            include: [Medico],
          },
          // Quién anuló la indicación (trazabilidad).
          { model: Usuario, as: 'UsuarioAnulacion', include: [Medico, Enfermero, Recepcionista] },
        ],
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
          ? indicaciones.filter((i) => i.Parte_Medico && i.Parte_Medico.id_internacion === idInternacion)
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

    // Los enlaces de paginación conservan los mensajes activos en la
    // query string (?fusion, ?identificado, ?mensajeExito, ?error).
    const paramsMensaje = ['fusion', 'identificado', 'mensajeExito', 'error']
      .filter((clave) => req.query[clave] !== undefined && req.query[clave] !== '')
      .map((clave) => `&${clave}=${encodeURIComponent(req.query[clave])}`)
      .join('');

    res.render('pacientes/historial', {
      mainClass: '',
      paciente,
      registros,
      alergiasPaciente,
      antecedentes,
      medicamentos,
      familiares,
      mensaje,
      paginacion: {
        pagina,
        totalPaginas,
        total: totalAdmisiones,
        porPagina: ADMISIONES_POR_PAGINA,
        paramsMensaje,
      },
    });
  } catch (error) {
    console.error('Error al cargar el historial del paciente:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el historial del paciente' });
  }
};

module.exports = {
  mostrarHistorialPaciente,
};
