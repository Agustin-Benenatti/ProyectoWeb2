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
const { Op } = require('sequelize');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente } = require('../utils/antecedentes');

// Normaliza textos libres: recorta los extremos y colapsa espacios repetidos
// para que "Dengue " y "Dengue" no generen registros duplicados en catálogos.
const normalizarTexto = (texto) => (texto || '').trim().replace(/\s+/g, ' ');

// Ventana anti doble-clic: evita crear registros idénticos en pocos segundos.
const VENTANA_DUPLICADO_MS = 30 * 1000;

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
      {
        model: AsignacionCama,
        include: [{
          model: Cama,
          attributes: ['numero_cama'],
          include: [{ model: Habitacion, as: 'Habitacion', attributes: ['nro_habitacion'] }],
        }],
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
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el panel médico' });
  }
};

// Carga todo lo necesario para la pantalla de evaluación médica.
const cargarDatosEvaluacionMedica = async (idInternacion, usuario) => {
  const internacion = await Internacion.findByPk(idInternacion, {
    include: [
      { model: Admision, include: [{ model: Paciente }] },
      {
        model: AsignacionCama,
        include: [{
          model: Cama,
          attributes: ['numero_cama'],
          include: [{ model: Habitacion, as: 'Habitacion', attributes: ['nro_habitacion'] }],
        }],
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
    // La internación de la indicación se deriva de su parte médico
    // (id_parte_medico → parte_medico.id_internacion).
    IndicacionEnfermeria.findAll({
      include: [
        Enfermero,
        {
          model: ParteMedico,
          where: { id_internacion: idInternacion },
          required: true,
          include: [Medico],
        },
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
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });
    }

    // Las internaciones dadas de alta o canceladas quedan selladas:
    // no se permiten nuevas evoluciones, estudios ni resultados.
    if (!datos.internacion.estado) {
      return res.redirect(
        `/internacion/historial/${id_internacion}?mensajeError=${encodeURIComponent('No se puede registrar una evolución en una internación dada de alta o cancelada.')}`
      );
    }

    res.render('medico/evaluacion', {
      mainClass: '',
      ...datos,
      evolucionExito: req.query.evolucionExito === '1',
      estudioSolicitado: req.query.estudioSolicitado === '1',
      estudioExito: req.query.estudioExito === '1',
      estudioError: req.query.estudioError || null,
      error: null,
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de evaluación médica:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el formulario de evaluación médica' });
  }
};

const guardarEvaluacionMedica = async (req, res) => {
  try {
    const { id_internacion } = req.params;
    const { id_medico, diagnostico, tratamiento, id_tipo_estudio, descripcion_estudio } = req.body;

    const internacion = await Internacion.findByPk(id_internacion);
    if (!internacion) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });
    }

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${id_internacion}?mensajeError=${encodeURIComponent('No se puede registrar una evolución en una internación dada de alta.')}`
      );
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

    const descripcionDiagnostico = normalizarTexto(diagnostico);
    const descripcionTratamiento = normalizarTexto(tratamiento);

    if (!descripcionDiagnostico || !descripcionTratamiento) {
      return renderError('El diagnóstico y el tratamiento son obligatorios.');
    }

    const medico = await Medico.findByPk(idMedicoFinal);
    if (!medico) {
      return renderError('El médico seleccionado no existe.');
    }

    // Estudio opcional solicitado junto con la evolución médica.
    const pideEstudio = Boolean(String(id_tipo_estudio || '').trim());
    const descripcionEstudio = normalizarTexto(descripcion_estudio);
    let tipoEstudioRegistro = null;

    if (pideEstudio) {
      if (!descripcionEstudio) {
        return renderError('Si seleccionaste un estudio, la descripción es obligatoria.');
      }
      tipoEstudioRegistro = await TipoEstudio.findByPk(id_tipo_estudio);
      if (!tipoEstudioRegistro) {
        return renderError('El tipo de estudio seleccionado no existe.');
      }
    }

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
      // Anti doble-clic: si ya existe un parte igual cargado hace segundos,
      // no se crea otro ni se duplica la indicación para enfermería.
      const parteReciente = await ParteMedico.findOne({
        where: {
          id_internacion,
          id_diagnostico: diagnosticoRegistro.id_diagnostico,
          id_tratamiento: tratamientoRegistro.id_tratamiento,
          fecha: { [Op.gte]: new Date(Date.now() - VENTANA_DUPLICADO_MS) },
        },
        transaction,
      });

      if (parteReciente) return;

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

      // La indicación se vincula a la internación a través del parte médico.
      await IndicacionEnfermeria.create(
        {
          id_parte_medico: parte.id_parte_medico,
          descripcion: descripcionTratamiento,
          estado: 'pendiente',
          fecha_indicacion: new Date(),
        },
        { transaction }
      );

      // Si pidió un estudio junto con la evolución, se registra en el mismo acto médico.
      if (pideEstudio) {
        await Estudio.create(
          {
            id_internacion,
            id_tipo_estudio: tipoEstudioRegistro.id_tipo_estudio,
            id_medico: idMedicoFinal,
            descripcion: descripcionEstudio,
            estado: 'solicitado',
            fecha_solicitud: new Date(),
          },
          { transaction }
        );
      }
    });

    res.redirect(`/personal-medico/evaluar/${id_internacion}?evolucionExito=1${pideEstudio ? '&estudioSolicitado=1' : ''}`);
  } catch (error) {
    console.error('Error al guardar la evaluación médica:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al guardar la evaluación médica' });
  }
};

// Solicita un estudio diagnóstico para una internación.
const crearEstudio = async (req, res) => {
  try {
    const { id_internacion } = req.params;
    const { id_tipo_estudio, descripcion } = req.body;

    const internacion = await Internacion.findByPk(id_internacion);
    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${id_internacion}?mensajeError=${encodeURIComponent('No se puede solicitar un estudio en una internación dada de alta o cancelada.')}`
      );
    }

    const descripcionEstudio = normalizarTexto(descripcion);
    if (!id_tipo_estudio || !descripcionEstudio) {
      return res.redirect(
        `/personal-medico/evaluar/${id_internacion}?estudioError=${encodeURIComponent('Seleccioná el tipo de estudio y escribí una descripción.')}`
      );
    }

    const tipoEstudio = await TipoEstudio.findByPk(id_tipo_estudio);
    if (!tipoEstudio) {
      return res.redirect(
        `/personal-medico/evaluar/${id_internacion}?estudioError=${encodeURIComponent('El tipo de estudio seleccionado no existe.')}`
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

    // Anti doble-clic: no se vuelve a pedir el mismo estudio recién solicitado.
    const estudioReciente = await Estudio.findOne({
      where: {
        id_internacion,
        id_tipo_estudio: tipoEstudio.id_tipo_estudio,
        descripcion: descripcionEstudio,
        fecha_solicitud: { [Op.gte]: new Date(Date.now() - VENTANA_DUPLICADO_MS) },
      },
    });

    if (estudioReciente) {
      return res.redirect(`/personal-medico/evaluar/${id_internacion}?estudioExito=1`);
    }

    await Estudio.create({
      id_internacion,
      id_tipo_estudio: tipoEstudio.id_tipo_estudio,
      id_medico: idMedicoFinal,
      descripcion: descripcionEstudio,
      estado: 'solicitado',
      fecha_solicitud: new Date(),
    });

    res.redirect(`/personal-medico/evaluar/${id_internacion}?estudioExito=1`);
  } catch (error) {
    console.error('Error al solicitar el estudio:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al solicitar el estudio' });
  }
};

// Registra el resultado de un estudio solicitado.
const registrarResultadoEstudio = async (req, res) => {
  try {
    const { id_estudio } = req.params;
    const { resultado } = req.body;

    const estudio = await Estudio.findByPk(id_estudio);
    if (!estudio) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Estudio no encontrado' });

    const internacion = await Internacion.findByPk(estudio.id_internacion);
    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${estudio.id_internacion}?mensajeError=${encodeURIComponent('No se puede registrar el resultado de un estudio en una internación dada de alta o cancelada.')}`
      );
    }

    // Máquina de estados: el resultado solo se registra sobre un estudio 'solicitado'.
    if (estudio.estado !== 'solicitado') {
      return res.redirect(
        `/personal-medico/evaluar/${estudio.id_internacion}?estudioError=${encodeURIComponent(
          estudio.estado === 'anulado' ? 'El estudio ya fue anulado.' : 'El estudio ya fue realizado.'
        )}`
      );
    }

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
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al registrar el resultado del estudio' });
  }
};

// Anula un parte médico y sus indicaciones pendientes.
const anularParte = async (req, res) => {
  try {
    if (!req.usuario || !['admin', 'medico'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const parte = await ParteMedico.findByPk(req.params.id);
    if (!parte) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Parte médico no encontrado' });

    // Solo puede anularlo el médico que lo firmó (o un administrador).
    if (req.usuario.rol === 'medico' && Number(req.usuario.id_medico) !== Number(parte.id_medico)) {
      return res.redirect(
        `/internacion/historial/${parte.id_internacion}?error=${encodeURIComponent('Solo el médico que firmó el parte o un administrador pueden anularlo.')}`
      );
    }

    const motivo = normalizarTexto(req.body.motivo || req.body.motivo_anulacion);
    if (!motivo) {
      return res.redirect(
        `/internacion/historial/${parte.id_internacion}?error=${encodeURIComponent('El motivo de anulación es obligatorio.')}`
      );
    }

    const internacion = await Internacion.findByPk(parte.id_internacion);
    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${internacion.id_internacion}?mensajeError=${encodeURIComponent('No se puede anular un parte médico de una internación dada de alta o cancelada.')}`
      );
    }

    if (parte.estado !== 'anulada') {
      const fechaAnulacion = new Date();
      await sequelize.transaction(async (transaction) => {
        await parte.update(
          {
            estado: 'anulada',
            motivo_anulacion: motivo,
            fecha_anulacion: fechaAnulacion,
            id_usuario_anulacion: req.usuario.id_usuario,
          },
          { transaction }
        );
        await IndicacionEnfermeria.update(
          {
            estado: 'anulada',
            motivo_anulacion: `Parte anulado: ${motivo}`,
            fecha_anulacion: fechaAnulacion,
            id_usuario_anulacion: req.usuario.id_usuario,
          },
          { where: { id_parte_medico: parte.id_parte_medico, estado: 'pendiente' }, transaction }
        );
      });
    }

    res.redirect(`/internacion/historial/${parte.id_internacion}?mensajeExito=${encodeURIComponent('Parte médico anulado.')}`);
  } catch (error) {
    console.error('Error al anular el parte médico:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al anular el parte médico' });
  }
};

// Anula un estudio solicitado o realizado (el resultado se conserva como evidencia).
const anularEstudio = async (req, res) => {
  try {
    if (!req.usuario || !['admin', 'medico'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const estudio = await Estudio.findByPk(req.params.id);
    if (!estudio) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Estudio no encontrado' });

    // Solo puede anularlo el médico que lo solicitó (o un administrador).
    if (req.usuario.rol === 'medico' && Number(req.usuario.id_medico) !== Number(estudio.id_medico)) {
      return res.redirect(
        `/personal-medico/evaluar/${estudio.id_internacion}?estudioError=${encodeURIComponent('Solo el médico que solicitó el estudio o un administrador pueden anularlo.')}`
      );
    }

    const motivo = normalizarTexto(req.body.motivo || req.body.motivo_anulacion);
    if (!motivo) {
      return res.redirect(
        `/personal-medico/evaluar/${estudio.id_internacion}?estudioError=${encodeURIComponent('El motivo de anulación es obligatorio.')}`
      );
    }

    const internacion = await Internacion.findByPk(estudio.id_internacion);
    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${internacion.id_internacion}?mensajeError=${encodeURIComponent('No se puede anular un estudio de una internación dada de alta o cancelada.')}`
      );
    }

    if (estudio.estado !== 'anulado') {
      // Un estudio 'realizado' se anula con motivo pero conserva resultado y fecha_resultado.
      await estudio.update({
        estado: 'anulado',
        motivo_anulacion: motivo,
        fecha_anulacion: new Date(),
        id_usuario_anulacion: req.usuario.id_usuario,
      });
    }

    res.redirect(`/personal-medico/evaluar/${estudio.id_internacion}?estudioExito=1`);
  } catch (error) {
    console.error('Error al anular el estudio:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al anular el estudio' });
  }
};

// Anula una indicación cargada por error.
const anularIndicacion = async (req, res) => {
  try {
    if (!req.usuario || !['admin', 'medico'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const indicacion = await IndicacionEnfermeria.findByPk(req.params.id);
    if (!indicacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Indicación no encontrada' });

    // La internación de la indicación se deriva de su parte médico
    // (id_parte_medico → parte_medico.id_internacion).
    const parte = await ParteMedico.findByPk(indicacion.id_parte_medico);
    if (!parte) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Parte médico no encontrado' });

    // Solo puede anularla el médico que la indicó (o un administrador).
    if (req.usuario.rol === 'medico' && Number(req.usuario.id_medico) !== Number(parte.id_medico)) {
      return res.redirect(
        `/internacion/historial/${parte.id_internacion}?error=${encodeURIComponent('Solo el médico que dio la indicación o un administrador pueden anularla.')}`
      );
    }
    const idInternacion = parte.id_internacion;

    const motivo = normalizarTexto(req.body.motivo || req.body.motivo_anulacion);
    if (!motivo) {
      return res.redirect(
        `/internacion/historial/${idInternacion}?error=${encodeURIComponent('El motivo de anulación es obligatorio.')}`
      );
    }

    const internacion = await Internacion.findByPk(idInternacion);
    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect(
        `/internacion/historial/${internacion.id_internacion}?mensajeError=${encodeURIComponent('No se puede anular una indicación de una internación dada de alta o cancelada.')}`
      );
    }

    if (indicacion.estado !== 'anulada') {
      // Una indicación 'realizada' conserva fecha_realizacion y id_enfermero como evidencia.
      await indicacion.update({
        estado: 'anulada',
        motivo_anulacion: motivo,
        fecha_anulacion: new Date(),
        id_usuario_anulacion: req.usuario.id_usuario,
      });
    }

    res.redirect(`/internacion/historial/${idInternacion}?mensajeExito=${encodeURIComponent('Indicación anulada.')}`);
  } catch (error) {
    console.error('Error al anular la indicación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al anular la indicación' });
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
