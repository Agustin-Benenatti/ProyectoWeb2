const Internacion = require('../models/InternacionModels');
const Admision = require('../models/AdmisionModels');
const Paciente = require('../models/PacienteModels');
const Habitacion = require('../models/HabitacionModels');
const AsignacionCama = require('../models/AsignacionCamaModels');
const Cama = require('../models/CamaModels');
const EvaluacionEnfermeria = require('../models/EvaluacionEnfermeriaModels');
const CuidadoPaciente = require('../models/CuidadosPacienteModels');
const ParteMedico = require('../models/ParteMedicoModels');
const Medico = require('../models/MedicoModels');
const Enfermero = require('../models/EnfermeroModels');
const Especializacion = require('../models/EspecializacionModels');
const Diagnostico = require('../models/DiagnosticoModels');
const Tratamiento = require('../models/TratamientoModels');
const IndicacionEnfermeria = require('../models/IndicacionEnfermeriaModels');
const TipoEstudio = require('../models/TipoEstudioModels');
const Estudio = require('../models/EstudioModels');
const sequelize = require('../config/db');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente } = require('../utils/antecedentes');

// Trae las internaciones activas junto con sus evaluaciones de enfermería
// y sus partes médicos, para separar las que están pendientes de evaluación médica.
const obtenerInternacionesConEvaluaciones = async () => {
  const internaciones = await Internacion.findAll({
    where: { estado: true },
    include: [
      {
        model: Admision,
        include: [{ model: Paciente, attributes: ['nombre', 'apellido', 'dni', 'sexo'] }],
      },
      { model: Habitacion, attributes: ['nro_habitacion'] },
      {
        model: AsignacionCama,
        include: [{ model: Cama, attributes: ['numero_cama'] }],
      },
    ],
    order: [['fecha_ingreso', 'DESC']],
  });

  const ids = internaciones.map((i) => i.id_internacion);
  if (ids.length === 0) return [];

  const evaluaciones = await EvaluacionEnfermeria.findAll({
    where: { id_internacion: ids, estado: 'activa' },
    include: [{ model: CuidadoPaciente, as: 'Cuidado' }],
    order: [['fecha_evaluacion', 'DESC']],
  });

  const partes = await ParteMedico.findAll({
    where: { id_internacion: ids, estado: 'activa' },
    include: [
      { model: Medico },
      { model: Diagnostico },
      { model: Tratamiento },
    ],
    order: [['fecha', 'DESC']],
  });

  return internaciones.map((internacion) => ({
    internacion,
    evaluaciones: evaluaciones.filter((e) => e.id_internacion === internacion.id_internacion),
    partes: partes.filter((p) => p.id_internacion === internacion.id_internacion),
  }));
};

const mostrarPanelMedico = async (req, res) => {
  try {
    const registros = await obtenerInternacionesConEvaluaciones();

    // Pendientes: ya tienen evaluación de enfermería pero todavía no parte médico.
    const pendientes = registros.filter(
      (r) => r.evaluaciones.length > 0 && r.partes.length === 0
    );

    // Evaluados: ya tienen al menos un parte médico.
    const evaluados = registros.filter((r) => r.partes.length > 0);

    res.render('medico/panel', {
      mainClass: '',
      pendientes,
      evaluados,
      mensajeExito: req.query.exito ? 'Evolución médica registrada correctamente.' : null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al cargar el panel médico:', error);
    res.status(500).send('Error al cargar el panel médico');
  }
};

// Carga todo lo necesario para la pantalla de evaluación médica.
const cargarDatosEvaluacionMedica = async (idInternacion, usuario) => {
  const internacion = await Internacion.findByPk(idInternacion, {
    include: [
      { model: Admision, include: [{ model: Paciente }] },
      { model: Habitacion, attributes: ['nro_habitacion'] },
      {
        model: AsignacionCama,
        include: [{ model: Cama, attributes: ['numero_cama'] }],
      },
    ],
  });

  if (!internacion) return null;

  const paciente = internacion.Admision ? internacion.Admision.Paciente : null;
  const idPaciente = paciente ? paciente.id_paciente : null;

  const [
    evaluaciones,
    medicos,
    partes,
    tiposEstudio,
    estudios,
    indicaciones,
    alergiasPaciente,
    antecedentesData,
    medicoLogueado,
  ] = await Promise.all([
    EvaluacionEnfermeria.findAll({
      where: { id_internacion: idInternacion, estado: 'activa' },
      include: [{ model: CuidadoPaciente, as: 'Cuidado' }],
      order: [['fecha_evaluacion', 'DESC']],
    }),
    Medico.findAll({
      where: { estado: true },
      include: [{ model: Especializacion }],
      order: [['apellido', 'ASC']],
    }),
    ParteMedico.findAll({
      where: { id_internacion: idInternacion },
      include: [Medico, Diagnostico, Tratamiento],
      order: [['fecha', 'DESC']],
    }),
    TipoEstudio.findAll({
      where: { estado: true },
      order: [['nombre', 'ASC']],
    }),
    Estudio.findAll({
      where: { id_internacion: idInternacion },
      include: [TipoEstudio, Medico],
      order: [['fecha_solicitud', 'DESC']],
    }),
    IndicacionEnfermeria.findAll({
      where: { id_internacion: idInternacion },
      include: [
        Enfermero,
        { model: ParteMedico, include: [Medico] },
      ],
      order: [['fecha_indicacion', 'DESC']],
    }),
    obtenerAlergiasPaciente(idPaciente),
    obtenerAntecedentesPaciente(idPaciente),
    usuario && usuario.id_medico
      ? Medico.findByPk(usuario.id_medico, { include: [{ model: Especializacion }] })
      : null,
  ]);

  return {
    internacion,
    evaluaciones,
    medicos,
    partes,
    alergiasPaciente,
    alergiasVerificadas: paciente ? paciente.alergias_verificadas : false,
    ...antecedentesData,
    antecedentesVerificados: paciente ? paciente.antecedentes_verificados : false,
    tiposEstudio,
    estudios,
    indicaciones,
    medicoLogueado,
    esAdmin: !!usuario && usuario.rol === 'admin',
    medicoSeleccionado: usuario && usuario.id_medico ? usuario.id_medico : null,
  };
};

const mostrarFormularioEvaluacion = async (req, res) => {
  try {
    const { id_internacion } = req.params;
    const datos = await cargarDatosEvaluacionMedica(id_internacion, req.usuario);

    if (!datos) {
      return res.status(404).send('Internación no encontrada');
    }

    res.render('medico/evaluacion', {
      mainClass: '',
      ...datos,
      estudioExito: req.query.estudioExito === '1',
      estudioError: req.query.estudioError || null,
      error: null,
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de evaluación médica:', error);
    res.status(500).send('Error al cargar el formulario de evaluación médica');
  }
};

const guardarEvaluacionMedica = async (req, res) => {
  try {
    const { id_internacion } = req.params;
    const { id_medico, diagnostico, tratamiento } = req.body;

    const internacion = await Internacion.findByPk(id_internacion);
    if (!internacion) {
      return res.status(404).send('Internación no encontrada');
    }

    if (!internacion.estado) {
      return res.status(400).send('No se puede registrar una evolución en una internación dada de alta.');
    }

    const renderError = async (mensaje) => {
      const datos = await cargarDatosEvaluacionMedica(id_internacion, req.usuario);
      return res.status(400).render('medico/evaluacion', {
        mainClass: '',
        ...datos,
        estudioExito: false,
        estudioError: null,
        error: mensaje,
      });
    };

    // El médico logueado es el responsable; el admin puede elegir uno.
    const esAdmin = req.usuario && req.usuario.rol === 'admin';
    const idMedicoSesion = req.usuario && req.usuario.id_medico ? req.usuario.id_medico : null;
    const idMedicoFinal = idMedicoSesion || (esAdmin ? Number(id_medico) : null);

    if (!idMedicoFinal) {
      return renderError('Tu usuario no tiene un perfil de médico asociado.');
    }

    if (!diagnostico || !diagnostico.trim() || !tratamiento || !tratamiento.trim()) {
      return renderError('El diagnóstico y el tratamiento son obligatorios.');
    }

    const medico = await Medico.findByPk(idMedicoFinal);
    if (!medico) {
      return renderError('El médico seleccionado no existe.');
    }

    const descripcionDiagnostico = diagnostico.trim();
    const descripcionTratamiento = tratamiento.trim();

    const [diagnosticoRegistro] = await Diagnostico.findOrCreate({
      where: { descripcion: descripcionDiagnostico },
      defaults: { descripcion: descripcionDiagnostico },
    });

    const [tratamientoRegistro] = await Tratamiento.findOrCreate({
      where: { descripcion: descripcionTratamiento },
      defaults: { descripcion: descripcionTratamiento },
    });

    // El parte médico y la indicación de enfermería se crean juntos.
    await sequelize.transaction(async (transaction) => {
      const parte = await ParteMedico.create(
        {
          id_internacion,
          id_medico: idMedicoFinal,
          id_diagnostico: diagnosticoRegistro.id_diagnostico,
          id_tratamiento: tratamientoRegistro.id_tratamiento,
          fecha: new Date(),
          estado: 'activa',
        },
        { transaction }
      );

      await IndicacionEnfermeria.create(
        {
          id_internacion,
          id_parte_medico: parte.id_parte_medico,
          descripcion: descripcionTratamiento,
          estado: 'pendiente',
          fecha_indicacion: new Date(),
        },
        { transaction }
      );
    });

    res.redirect('/medico?exito=1');
  } catch (error) {
    console.error('Error al guardar la evaluación médica:', error);
    res.status(500).send('Error al guardar la evaluación médica');
  }
};

// Solicita un estudio diagnóstico para una internación.
const crearEstudio = async (req, res) => {
  try {
    const { id_internacion } = req.params;
    const { id_tipo_estudio, descripcion } = req.body;

    const internacion = await Internacion.findByPk(id_internacion);
    if (!internacion) return res.status(404).send('Internación no encontrada');

    if (!id_tipo_estudio || !descripcion || !descripcion.trim()) {
      return res.redirect(
        `/personal-medico/evaluar/${id_internacion}?estudioError=${encodeURIComponent('Seleccioná el tipo de estudio y escribí una descripción.')}`
      );
    }

    const idMedicoSesion = req.usuario && req.usuario.id_medico ? req.usuario.id_medico : null;
    const esAdmin = req.usuario && req.usuario.rol === 'admin';
    const idMedicoFinal = idMedicoSesion || (esAdmin ? Number(req.body.id_medico) : null);

    if (!idMedicoFinal) {
      return res.redirect(
        `/personal-medico/evaluar/${id_internacion}?estudioError=${encodeURIComponent('Tu usuario no tiene un perfil de médico asociado.')}`
      );
    }

    const medico = await Medico.findByPk(idMedicoFinal);
    if (!medico) {
      return res.redirect(
        `/personal-medico/evaluar/${id_internacion}?estudioError=${encodeURIComponent('El médico seleccionado no existe.')}`
      );
    }

    await Estudio.create({
      id_internacion,
      id_tipo_estudio,
      id_medico: idMedicoFinal,
      descripcion: descripcion.trim(),
      estado: 'solicitado',
      fecha_solicitud: new Date(),
    });

    res.redirect(`/personal-medico/evaluar/${id_internacion}?estudioExito=1`);
  } catch (error) {
    console.error('Error al solicitar el estudio:', error);
    res.status(500).send('Error al solicitar el estudio');
  }
};

// Registra el resultado de un estudio solicitado.
const registrarResultadoEstudio = async (req, res) => {
  try {
    const { id_estudio } = req.params;
    const { resultado } = req.body;

    const estudio = await Estudio.findByPk(id_estudio);
    if (!estudio) return res.status(404).send('Estudio no encontrado');

    if (!resultado || !resultado.trim()) {
      return res.redirect(
        `/personal-medico/evaluar/${estudio.id_internacion}?estudioError=${encodeURIComponent('Ingresá el resultado del estudio.')}`
      );
    }

    await estudio.update({
      resultado: resultado.trim(),
      estado: 'realizado',
      fecha_resultado: new Date(),
    });

    res.redirect(`/personal-medico/evaluar/${estudio.id_internacion}?estudioExito=1`);
  } catch (error) {
    console.error('Error al registrar el resultado del estudio:', error);
    res.status(500).send('Error al registrar el resultado del estudio');
  }
};

// Anula un parte médico y sus indicaciones pendientes.
const anularParte = async (req, res) => {
  try {
    const parte = await ParteMedico.findByPk(req.params.id);
    if (!parte) return res.status(404).send('Parte médico no encontrado');

    if (parte.estado !== 'anulada') {
      await sequelize.transaction(async (transaction) => {
        await parte.update({ estado: 'anulada' }, { transaction });
        await IndicacionEnfermeria.update(
          { estado: 'anulada' },
          { where: { id_parte_medico: parte.id_parte_medico, estado: 'pendiente' }, transaction }
        );
      });
    }

    res.redirect(`/internacion/historial/${parte.id_internacion}?mensajeExito=${encodeURIComponent('Parte médico anulado.')}`);
  } catch (error) {
    console.error('Error al anular el parte médico:', error);
    res.status(500).send('Error al anular el parte médico');
  }
};

// Anula un estudio solicitado.
const anularEstudio = async (req, res) => {
  try {
    const estudio = await Estudio.findByPk(req.params.id);
    if (!estudio) return res.status(404).send('Estudio no encontrado');

    if (estudio.estado !== 'anulado') {
      await estudio.update({ estado: 'anulado' });
    }

    res.redirect(`/personal-medico/evaluar/${estudio.id_internacion}?estudioExito=1`);
  } catch (error) {
    console.error('Error al anular el estudio:', error);
    res.status(500).send('Error al anular el estudio');
  }
};

// Anula una indicación cargada por error.
const anularIndicacion = async (req, res) => {
  try {
    const indicacion = await IndicacionEnfermeria.findByPk(req.params.id);
    if (!indicacion) return res.status(404).send('Indicación no encontrada');

    if (indicacion.estado !== 'anulada') {
      await indicacion.update({ estado: 'anulada' });
    }

    res.redirect(`/internacion/historial/${indicacion.id_internacion}?mensajeExito=${encodeURIComponent('Indicación anulada.')}`);
  } catch (error) {
    console.error('Error al anular la indicación:', error);
    res.status(500).send('Error al anular la indicación');
  }
};

module.exports = {
  mostrarPanelMedico,
  mostrarFormularioEvaluacion,
  guardarEvaluacionMedica,
  crearEstudio,
  registrarResultadoEstudio,
  anularParte,
  anularEstudio,
  anularIndicacion,
  obtenerInternacionesConEvaluaciones,
};
