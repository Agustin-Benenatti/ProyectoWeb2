const Internacion = require('../models/InternacionModels');
const Habitacion = require('../models/HabitacionModels');
const MotivoInternacion = require('../models/MotivoInternacionModels');
const Admision = require('../models/AdmisionModels');
const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const TipoAdmision = require('../models/TipoAdmisionModels');
const Cama = require('../models/CamaModels');
const AsignacionCama = require('../models/AsignacionCamaModels');
const Ala = require('../models/AlaModels');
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
const { registrarEstadia, cerrarEstadia } = require('../utils/historialCamas');
const Usuario = require('../models/UsuarioModels');
const Recepcionista = require('../models/RecepcionistaModels');
const sequelize = require('../config/db');

// Error de validación: se muestra en el formulario en lugar de provocar un error 500.
const errorDeValidacion = (mensaje) => {
  const error = new Error(mensaje);
  error.esErrorDeValidacion = true;
  return error;
};

// Carga los datos necesarios para renderizar el formulario de internación.
const cargarDatosFormularioInternacion = async (id_admision, id_ala = null, nro_habitacion = null) => {
  const admision = await Admision.findByPk(id_admision, {
    include: [
      { model: Paciente, include: [ObraSocial] },
      TipoAdmision,
    ],
  });

  if (!admision || !admision.Paciente) return null;

  const internacionActiva = await Internacion.findOne({
    where: { id_admision, estado: true },
  });

  const habitacionWhere = { estado: true };
  if (id_ala) habitacionWhere.id_ala = id_ala;
  if (nro_habitacion) habitacionWhere.nro_habitacion = nro_habitacion;

  const habitaciones = await Habitacion.findAll({
    include: [
      {
        model: Cama,
        as: 'Camas',
        where: { estado: true, higiene: true },
        required: true,
        attributes: ['id_cama', 'numero_cama', 'estado', 'higiene'],
      },
      {
        model: Ala,
        as: 'Ala',
        attributes: ['id_ala', 'nombre_ala'],
      },
    ],
    where: habitacionWhere,
    order: [
      [{ model: Ala, as: 'Ala' }, 'nombre_ala', 'ASC'],
      ['nro_habitacion', 'ASC'],
    ],
    distinct: true,
  });

  // Sexos de los pacientes internados en cada habitación. La habitación de la
  // internación se deriva de su cama actual (asignacion_cama → cama).
  const internacionesHabitaciones = await Internacion.findAll({
    where: { estado: true },
    include: [
      { model: Admision, include: [{ model: Paciente, attributes: ['sexo'] }] },
      {
        model: AsignacionCama,
        required: true,
        include: [{ model: Cama, attributes: ['id_habitacion'], required: true }],
      },
    ],
  });

  const sexosPorHabitacion = new Map();
  for (const internacion of internacionesHabitaciones) {
    const asignacion = (internacion.AsignacionCamas || [])[0];
    const sexo = internacion.Admision && internacion.Admision.Paciente
      ? internacion.Admision.Paciente.sexo
      : null;
    if (!asignacion || !asignacion.Cama || !sexo) continue;
    const sexos = sexosPorHabitacion.get(asignacion.Cama.id_habitacion) || [];
    sexos.push(sexo);
    sexosPorHabitacion.set(asignacion.Cama.id_habitacion, sexos);
  }

  // La vista arma los selects con JSON.stringify: se pasan objetos planos.
  const habitacionesParaVista = habitaciones.map((habitacion) => ({
    ...habitacion.get({ plain: true }),
    sexosOcupantes: sexosPorHabitacion.get(habitacion.id_habitacion) || [],
  }));

  const motivos = await MotivoInternacion.findAll({
    attributes: ['id_motivo_internacion', 'nombre_motivo'],
  });

  const alas = await Ala.findAll({
    attributes: ['id_ala', 'nombre_ala'],
    order: [['nombre_ala', 'ASC']],
  });

  const alergiasPaciente = await obtenerAlergiasPaciente(admision.Paciente.id_paciente);

  return {
    admision,
    habitaciones: habitacionesParaVista,
    motivos,
    alas,
    sexoPacienteActual: admision.Paciente.sexo,
    internacionActiva: !!internacionActiva,
    alergiasPaciente,
    alergiasVerificadas: admision.Paciente.alergias_verificadas,
  };
};

const mostrarFormularioInternacion = async (req, res) => {
  try {
    const { id_admision } = req.params;
    const id_ala = req.query.id_ala ? parseInt(req.query.id_ala) : null;
    const nro_habitacion = req.query.nro_habitacion ? parseInt(req.query.nro_habitacion) : null;

    const datos = await cargarDatosFormularioInternacion(id_admision, id_ala, nro_habitacion);
    if (!datos) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Admisión o paciente no encontrado' });
    }

    res.render('internacion/generar', {
      ...datos,
      mainClass: '',
      error: null,
      yaInternado: datos.internacionActiva,
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de internación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el formulario de internación' });
  }
};

const crearInternacion = async (req, res) => {
  try {
    const {
      id_admision,
      id_habitacion,
      id_motivo_internacion,
      fecha_ingreso,
      id_cama
    } = req.body;

    // El estado nunca se toma del formulario: toda internación nueva se crea activa.
    const renderErrorCrear = async (mensaje, opciones = {}) => {
      const datos = await cargarDatosFormularioInternacion(id_admision);
      if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Admisión o paciente no encontrado' });

      return res.status(opciones.status || 400).render('internacion/generar', {
        ...datos,
        mainClass: '',
        error: mensaje,
        yaInternado: opciones.yaInternado !== undefined ? opciones.yaInternado : datos.internacionActiva,
      });
    };

    if (!id_admision || !id_habitacion || !id_motivo_internacion || !fecha_ingreso || !id_cama) {
      return renderErrorCrear('Todos los campos son obligatorios.');
    }

    // Validacion: la fecha de ingreso debe ser una fecha válida.
    // Ojo: new Date('YYYY-MM-DD') se interpreta como medianoche UTC y corre un día
    // hacia atrás en horarios negativos; por eso se parsea como fecha local.
    const parsearFechaLocal = (valor) => {
      const texto = String(valor || '').trim();
      const soloFecha = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (soloFecha) {
        return new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]));
      }
      return new Date(texto);
    };

    const fechaIngresada = parsearFechaLocal(fecha_ingreso);
    if (Number.isNaN(fechaIngresada.getTime())) {
      return renderErrorCrear('La fecha de ingreso no es válida.');
    }

    // Validacion: la fecha de ingreso no puede ser anterior a 1900
    if (fechaIngresada.getFullYear() < 1900) {
      return renderErrorCrear('La fecha de ingreso no puede ser anterior al año 1900.');
    }

    // Validacion: la fecha de ingreso no puede ser posterior a la actual
    const fechaActual = new Date();
    fechaIngresada.setHours(0, 0, 0, 0);
    fechaActual.setHours(0, 0, 0, 0);

    if (fechaIngresada > fechaActual) {
      return renderErrorCrear('La fecha de ingreso no puede ser posterior a la fecha actual.');
    }

    // Verificamos que la admisión exista y siga activa.
    const admisionActual = await Admision.findByPk(id_admision, {
      include: [{ model: Paciente, attributes: ['id_paciente', 'sexo'] }],
    });
    if (!admisionActual || !admisionActual.Paciente) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Admisión no encontrada' });
    }

    if (!admisionActual.estado) {
      return renderErrorCrear('La admisión no está activa: no se puede registrar una internación.');
    }

    // Validacion: la fecha de ingreso no puede ser anterior a la fecha de admisión
    // (se comparan las fechas, con una tolerancia de 1 minuto).
    const diaAdmision = new Date(admisionActual.fecha_admision);
    diaAdmision.setHours(0, 0, 0, 0);
    const toleranciaMs = 60 * 1000;

    if (fechaIngresada.getTime() < diaAdmision.getTime() - toleranciaMs) {
      return renderErrorCrear('La fecha de ingreso no puede ser anterior a la fecha de admisión.');
    }

    const id_paciente = admisionActual.id_paciente;
    const sexoPaciente = admisionActual.Paciente.sexo;

    // Verificamos si ya existe una internación activa para ese paciente.
    const internacionExistente = await Internacion.findOne({
      where: { estado: true },
      include: { model: Admision, where: { id_paciente } },
    });

    if (internacionExistente) {
      return renderErrorCrear('El paciente ya posee una internación activa.', { yaInternado: true });
    }

    // Verificamos que el motivo de internación exista.
    const motivoSeleccionado = await MotivoInternacion.findByPk(id_motivo_internacion);
    if (!motivoSeleccionado) {
      return renderErrorCrear('El motivo de internación seleccionado no existe.');
    }

    // Revalidamos cama, habitación y compatibilidad de sexo en el servidor.
    let errorAsignacion = null;
    const habitacionSeleccionada = await Habitacion.findByPk(id_habitacion);
    const camaSeleccionada = await Cama.findByPk(id_cama);

    if (!habitacionSeleccionada || !habitacionSeleccionada.estado) {
      errorAsignacion = 'La habitación seleccionada no está disponible.';
    } else if (!camaSeleccionada || Number(camaSeleccionada.id_habitacion) !== Number(id_habitacion)) {
      errorAsignacion = 'La cama seleccionada no pertenece a la habitación indicada.';
    } else if (!camaSeleccionada.estado) {
      errorAsignacion = 'La cama seleccionada está ocupada.';
    } else if (!camaSeleccionada.higiene) {
      errorAsignacion = 'La cama seleccionada no está higienizada.';
    } else {
      const ocupacionActiva = await AsignacionCama.findOne({
        where: { id_cama },
        include: [{ model: Internacion, where: { estado: true }, required: true }],
      });
      if (ocupacionActiva) {
        errorAsignacion = 'La cama ya está ocupada por una internación activa.';
      }
    }

    if (!errorAsignacion) {
      // La habitación de cada internación se deriva de su cama actual
      // (asignacion_cama → cama): se filtra por la habitación de la cama elegida.
      const internacionesHabitacion = await Internacion.findAll({
        where: { estado: true },
        include: [
          {
            model: Admision,
            include: [{ model: Paciente, attributes: ['sexo'] }],
          },
          {
            model: AsignacionCama,
            required: true,
            include: [{ model: Cama, where: { id_habitacion }, required: true }],
          },
        ],
      });

      const haySexoOpuesto = internacionesHabitacion.some(
        (i) => i.Admision && i.Admision.Paciente && i.Admision.Paciente.sexo !== sexoPaciente
      );

      if (haySexoOpuesto) {
        errorAsignacion = 'La habitación ya está ocupada por un paciente de sexo diferente.';
      }
    }

    if (errorAsignacion) {
      return renderErrorCrear(errorAsignacion);
    }

    // Creamos la internación, la asignación de cama y la ocupación en una transacción.
    // Las validaciones críticas se repiten dentro de la transacción (con lock sobre la cama)
    // para evitar condiciones de carrera y dobles envíos del formulario.
    let nuevaInternacion;
    try {
      nuevaInternacion = await sequelize.transaction(async (transaction) => {
        await sequelize.query(
          'SELECT id_cama FROM cama WHERE id_cama = ? FOR UPDATE',
          { replacements: [id_cama], transaction }
        );

        const ocupacionRevalidada = await AsignacionCama.findOne({
          where: { id_cama },
          include: [{ model: Internacion, where: { estado: true }, required: true }],
          transaction,
        });
        if (ocupacionRevalidada) {
          throw errorDeValidacion('La cama ya está ocupada por una internación activa.');
        }

        const internacionRevalidada = await Internacion.findOne({
          where: { estado: true },
          include: { model: Admision, where: { id_paciente } },
          transaction,
        });
        if (internacionRevalidada) {
          throw errorDeValidacion('El paciente ya posee una internación activa.');
        }

        const internacionesHabitacionTx = await Internacion.findAll({
          where: { estado: true },
          include: [
            {
              model: Admision,
              include: [{ model: Paciente, attributes: ['sexo'] }],
            },
            {
              model: AsignacionCama,
              required: true,
              include: [{ model: Cama, where: { id_habitacion }, required: true }],
            },
          ],
          transaction,
        });

        const haySexoOpuestoTx = internacionesHabitacionTx.some(
          (i) => i.Admision && i.Admision.Paciente && i.Admision.Paciente.sexo !== sexoPaciente
        );
        if (haySexoOpuestoTx) {
          throw errorDeValidacion('La habitación ya está ocupada por un paciente de sexo diferente.');
        }

        // La habitación no se guarda: se deriva de la cama asignada.
        const creada = await Internacion.create(
          {
            id_admision,
            id_motivo_internacion,
            fecha_ingreso,
            estado: true,
          },
          { transaction }
        );

        await AsignacionCama.create(
          {
            id_internacion: creada.id_internacion,
            id_cama,
          },
          { transaction }
        );

        await Cama.update({ estado: false }, { where: { id_cama }, transaction });

        await registrarEstadia(creada.id_internacion, id_cama, 'ingreso', transaction);

        return creada;
      });
    } catch (errorTx) {
      if (errorTx && errorTx.esErrorDeValidacion) {
        return renderErrorCrear(errorTx.message);
      }
      throw errorTx;
    }

    const mensajeExito = encodeURIComponent('La internación se creó correctamente.');
    res.redirect(`/enfermeria/evaluar/${nuevaInternacion.id_internacion}?mensajeExito=${mensajeExito}`);

  } catch (error) {
    console.error('Error al crear la internación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno del servidor' });
  }
};



const mostrarListaInternacion = async (req, res) => {
  try {
    const internaciones = await Internacion.findAll({
      where: {estado:true}, //solo muestro las internaciones activas
      include: [
        {
          model: Admision,
          include: [
            {
              model: Paciente,
              attributes: ['nombre', 'apellido', 'dni']
            }
          ]
        },
        {
          model: MotivoInternacion,
          attributes: ['nombre_motivo']
        },
        {
          model: AsignacionCama,
          include: [
            {
              model: Cama,
              attributes: ['numero_cama'],
              include: [{ model: Habitacion, as: 'Habitacion', attributes: ['nro_habitacion'] }],
            }
          ]
        }
      ]
    });

    res.render('internacion/lista', {
      internaciones,
      mainClass: '',
      mensajeExito: req.query.mensajeExito || null,
      mensajeError: req.query.mensajeError || null
    });

  } catch (error) {
    console.error('Error al cargar la lista de internaciones:', error.message);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar las internaciones' });
  }
};

// Datos para trasladar una internación a otra cama.
const cargarDatosTraslado = async (idInternacion) => {
  const internacion = await Internacion.findByPk(idInternacion, {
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
  });

  if (!internacion) return null;

  const habitaciones = await Habitacion.findAll({
    where: { estado: true },
    include: [
      {
        model: Cama,
        as: 'Camas',
        where: { estado: true, higiene: true },
        required: true,
        attributes: ['id_cama', 'numero_cama'],
      },
      { model: Ala, as: 'Ala', attributes: ['nombre_ala'] },
    ],
    order: [
      [{ model: Ala, as: 'Ala' }, 'nombre_ala', 'ASC'],
      ['nro_habitacion', 'ASC'],
    ],
  });

  return { internacion, habitaciones };
};

const mostrarFormularioTraslado = async (req, res) => {
  try {
    const datos = await cargarDatosTraslado(req.params.id_internacion);
    if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!datos.internacion.estado) {
      return res.redirect(`/internacion?mensajeError=${encodeURIComponent('La internación no está activa.')}`);
    }

    res.render('internacion/trasladar', {
      mainClass: '',
      ...datos,
      error: null,
    });
  } catch (error) {
    console.error('Error al mostrar el traslado:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al mostrar el traslado' });
  }
};

const trasladarInternacion = async (req, res) => {
  try {
    const datos = await cargarDatosTraslado(req.params.id_internacion);
    if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    const { internacion } = datos;
    if (!internacion.estado) {
      return res.redirect(`/internacion?mensajeError=${encodeURIComponent('La internación no está activa.')}`);
    }

    const renderError = (error, status = 400) =>
      res.status(status).render('internacion/trasladar', {
        mainClass: '',
        ...datos,
        error,
      });

    const idCama = parseInt(req.body.id_cama, 10);
    const cama = await Cama.findByPk(idCama);

    // Trasladar a la misma cama no tiene sentido: mensaje propio y claro.
    const asignacionActual = await AsignacionCama.findOne({
      where: { id_internacion: req.params.id_internacion },
    });
    if (asignacionActual && Number(asignacionActual.id_cama) === idCama) {
      return renderError('El paciente ya está en esa cama: elegí otra cama para el traslado.');
    }

    if (!cama || !cama.estado || !cama.higiene) {
      return renderError('La cama seleccionada no está libre y higienizada.');
    }

    const habitacion = await Habitacion.findByPk(cama.id_habitacion);
    if (!habitacion || !habitacion.estado) {
      return renderError('La habitación seleccionada no está disponible.');
    }

    const paciente = internacion.Admision ? internacion.Admision.Paciente : null;
    const sexo = paciente ? paciente.sexo : null;

    const internacionesDestino = await Internacion.findAll({
      where: { estado: true },
      include: [
        {
          model: Admision,
          include: [{ model: Paciente, attributes: ['sexo'] }],
        },
        {
          model: AsignacionCama,
          required: true,
          include: [{ model: Cama, where: { id_habitacion: cama.id_habitacion }, required: true }],
        },
      ],
    });

    const haySexoOpuesto = internacionesDestino.some(
      (otra) =>
        otra.id_internacion !== Number(internacion.id_internacion) &&
        otra.Admision &&
        otra.Admision.Paciente &&
        otra.Admision.Paciente.sexo !== sexo
    );

    if (haySexoOpuesto) {
      return renderError('La habitación ya tiene un paciente de sexo diferente.');
    }

    const asignacion = await AsignacionCama.findOne({
      where: { id_internacion: internacion.id_internacion },
    });

    if (asignacion && Number(asignacion.id_cama) === Number(cama.id_cama)) {
      return renderError('El paciente ya está en esa cama.');
    }

    // El traslado se hace en una transacción: con lock sobre la cama destino se
    // revalida que siga libre y que se mantenga la compatibilidad de sexo.
    try {
      await sequelize.transaction(async (transaction) => {
        await sequelize.query(
          'SELECT id_cama FROM cama WHERE id_cama = ? FOR UPDATE',
          { replacements: [cama.id_cama], transaction }
        );

        const ocupacionDestino = await AsignacionCama.findOne({
          where: { id_cama: cama.id_cama },
          include: [{ model: Internacion, where: { estado: true }, required: true }],
          transaction,
        });
        if (ocupacionDestino) {
          throw errorDeValidacion('La cama ya está ocupada por una internación activa.');
        }

        const internacionesDestinoTx = await Internacion.findAll({
          where: { estado: true },
          include: [
            {
              model: Admision,
              include: [{ model: Paciente, attributes: ['sexo'] }],
            },
            {
              model: AsignacionCama,
              required: true,
              include: [{ model: Cama, where: { id_habitacion: cama.id_habitacion }, required: true }],
            },
          ],
          transaction,
        });

        const haySexoOpuestoTx = internacionesDestinoTx.some(
          (otra) =>
            otra.id_internacion !== Number(internacion.id_internacion) &&
            otra.Admision &&
            otra.Admision.Paciente &&
            otra.Admision.Paciente.sexo !== sexo
        );
        if (haySexoOpuestoTx) {
          throw errorDeValidacion('La habitación ya tiene un paciente de sexo diferente.');
        }

        if (asignacion) {
          await Cama.update(
            { estado: true, higiene: false },
            { where: { id_cama: asignacion.id_cama }, transaction }
          );
          await asignacion.update({ id_cama: cama.id_cama }, { transaction });
        } else {
          await AsignacionCama.create(
            { id_internacion: internacion.id_internacion, id_cama: cama.id_cama },
            { transaction }
          );
        }

        // Historial de camas: se cierra la estadía anterior y se abre la nueva.
        await cerrarEstadia(internacion.id_internacion, transaction);
        await registrarEstadia(internacion.id_internacion, cama.id_cama, 'traslado', transaction);

        await Cama.update({ estado: false }, { where: { id_cama: cama.id_cama }, transaction });
        // La habitación de la internación se deriva de su cama actual: no se guarda.
      });
    } catch (errorTx) {
      if (errorTx && errorTx.esErrorDeValidacion) {
        return renderError(errorTx.message);
      }
      throw errorTx;
    }

    res.redirect(`/internacion/historial/${internacion.id_internacion}?mensajeExito=${encodeURIComponent('Paciente trasladado correctamente.')}`);
  } catch (error) {
    console.error('Error al trasladar la internación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al trasladar la internación' });
  }
};

// Cuenta los registros clínicos de una internación. Las indicaciones se
// derivan del parte médico (id_parte_medico → parte_medico.id_internacion).
const contarRegistrosClinicos = async (idInternacion) => {
  const [evaluaciones, partes, estudios, indicaciones] = await Promise.all([
    EvaluacionEnfermeria.count({ where: { id_internacion: idInternacion } }),
    ParteMedico.count({ where: { id_internacion: idInternacion } }),
    Estudio.count({ where: { id_internacion: idInternacion } }),
    IndicacionEnfermeria.count({
      include: [{ model: ParteMedico, where: { id_internacion: idInternacion }, required: true }],
    }),
  ]);

  return evaluaciones + partes + estudios + indicaciones;
};

const cargarDatosCancelacion = async (idInternacion) => {
  const internacion = await Internacion.findByPk(idInternacion, {
    include: [
      {
        model: Admision,
        include: [{ model: Paciente, attributes: ['nombre', 'apellido', 'dni'] }],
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
  });

  if (!internacion) return null;

  const registros = await contarRegistrosClinicos(idInternacion);
  return { internacion, registros };
};

const mostrarFormularioCancelacion = async (req, res) => {
  try {
    if (!req.usuario || !['admin', 'medico'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const datos = await cargarDatosCancelacion(req.params.id_internacion);
    if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!datos.internacion.estado) {
      return res.redirect(`/internacion?mensajeError=${encodeURIComponent('La internación no está activa.')}`);
    }

    res.render('internacion/cancelar', {
      mainClass: '',
      ...datos,
      error: null,
    });
  } catch (error) {
    console.error('Error al mostrar la cancelación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al mostrar la cancelación' });
  }
};

const cancelarInternacion = async (req, res) => {
  try {
    if (!req.usuario || !['admin', 'medico'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const datos = await cargarDatosCancelacion(req.params.id_internacion);
    if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    const { internacion, registros } = datos;

    if (!internacion.estado) {
      return res.redirect(`/internacion?mensajeError=${encodeURIComponent('La internación no está activa.')}`);
    }

    if (registros > 0) {
      return res.status(400).render('internacion/cancelar', {
        mainClass: '',
        ...datos,
        error: 'La internación ya tiene registros clínicos. Usá el alta médica en lugar de cancelarla.',
      });
    }

    const motivo = (req.body.motivo_cancelacion || '').trim().slice(0, 255)
      || 'Cancelación por error de carga';

    await sequelize.transaction(async (transaction) => {
      const asignacion = await AsignacionCama.findOne({
        where: { id_internacion: internacion.id_internacion },
        transaction,
      });

      if (asignacion) {
        await Cama.update(
          { estado: true, higiene: false },
          { where: { id_cama: asignacion.id_cama }, transaction }
        );
      }

      await internacion.update(
        { estado: false, fecha_salida: new Date(), motivo_cancelacion: motivo },
        { transaction }
      );

      // Historial de camas: se cierra la estadía abierta de la internación.
      await cerrarEstadia(internacion.id_internacion, transaction);
    });

    res.redirect(`/internacion?mensajeExito=${encodeURIComponent('Internación cancelada correctamente.')}`);
  } catch (error) {
    console.error('Error al cancelar la internación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cancelar la internación' });
  }
};

const mostrarFormularioAlta = async (req, res) => {  try {
    if (!req.usuario || !['medico', 'admin'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const { id_internacion } = req.params;

    const internacion = await Internacion.findByPk(id_internacion, {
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

    if (!internacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!internacion.estado) {
      return res.redirect('/internacion?mensajeError=La internación ya fue dada de alta');
    }

    // Controles pendientes que bloquean el alta.
    const indicacionesPendientes = await IndicacionEnfermeria.count({
      where: { estado: 'pendiente' },
      include: [{ model: ParteMedico, where: { id_internacion }, required: true }],
    });
    const estudiosSinResultado = await Estudio.count({
      where: { id_internacion, estado: 'solicitado' },
    });

    res.render('internacion/alta', {
      mainClass: '',
      internacion,
      indicacionesPendientes,
      estudiosSinResultado,
      mensajeError: req.query.mensajeError || null,
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de alta:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el formulario de alta' });
  }
};

const darAltaInternacion = async (req, res) => {
  try {
    // El alta es una decisión médica: solo médico o admin.
    if (!req.usuario || !['medico', 'admin'].includes(req.usuario.rol)) {
      return res.status(403).render('errores/403', { mainClass: '' });
    }

    const { id_internacion } = req.params;
    const { indicaciones_alta, receta_alta, seguimiento_alta } = req.body;

    const internacion = await Internacion.findByPk(id_internacion);

    if (!internacion || !internacion.estado) {
      return res.redirect('/internacion?mensajeError=La internación ya fue dada de alta o no existe');
    }

    // No se da de alta con indicaciones pendientes o estudios sin resultado.
    const indicacionesPendientes = await IndicacionEnfermeria.count({
      where: { estado: 'pendiente' },
      include: [{ model: ParteMedico, where: { id_internacion }, required: true }],
    });
    const estudiosSinResultado = await Estudio.count({
      where: { id_internacion, estado: 'solicitado' },
    });

    if (indicacionesPendientes > 0 || estudiosSinResultado > 0) {
      const mensajeError = encodeURIComponent(
        `Hay ${indicacionesPendientes} indicaciones pendientes y ${estudiosSinResultado} estudios sin resultado`
      );
      return res.redirect(`/internacion/${id_internacion}/alta?mensajeError=${mensajeError}`);
    }

    // El egreso no puede quedar en blanco: el paciente se va con indicaciones escritas.
    const indicacionesTexto = (indicaciones_alta || '').trim();
    const recetaTexto = (receta_alta || '').trim();
    const seguimientoTexto = (seguimiento_alta || '').trim();

    if (!indicacionesTexto) {
      return res.redirect(
        `/internacion/${id_internacion}/alta?mensajeError=${encodeURIComponent('Las indicaciones de egreso son obligatorias: el paciente debe irse con indicaciones escritas.')}`
      );
    }

    if ([indicacionesTexto, recetaTexto, seguimientoTexto].some((texto) => texto.length > 255)) {
      return res.redirect(
        `/internacion/${id_internacion}/alta?mensajeError=${encodeURIComponent('Los datos de egreso no pueden superar los 255 caracteres cada uno.')}`
      );
    }

    // Alta atómica: internación, liberación de cama e historial en una sola transacción.
    await sequelize.transaction(async (transaction) => {
      const [filasActualizadas] = await Internacion.update(
        {
          estado: false,
          fecha_salida: new Date(),
          indicaciones_alta: indicacionesTexto,
          receta_alta: recetaTexto || null,
          seguimiento_alta: seguimientoTexto || null,
          // Firma del alta: queda registrado el usuario (médico o admin).
          id_usuario_alta: req.usuario ? req.usuario.id_usuario : null,
        },
        { where: { id_internacion, estado: true }, transaction }
      );

      // Si no se actualizó ninguna fila, la internación ya estaba dada de alta.
      if (!filasActualizadas) {
        throw errorDeValidacion('La internación ya fue dada de alta.');
      }

      // Buscar y liberar cama asociada
      const asignacion = await AsignacionCama.findOne({
        where: { id_internacion: id_internacion },
        transaction,
      });

      if (asignacion) {
        await Cama.update(
          { estado: true, higiene: false }, // La cama queda libre pero sucia
          { where: { id_cama: asignacion.id_cama }, transaction }
        );
      }

      // Historial de camas: se cierra la estadía abierta de la internación.
      await cerrarEstadia(id_internacion, transaction);
    });

    res.redirect('/internacion?mensajeExito=Internación dada de alta correctamente');
  } catch (error) {
    if (error && error.esErrorDeValidacion) {
      return res.redirect(`/internacion?mensajeError=${encodeURIComponent(error.message)}`);
    }
    console.error('Error al dar de alta la internación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno al dar de alta la internación' });
  }
};

const mostrarHistorialEnfermeria = async (req, res) => {
  try {
    const { id_internacion } = req.params;

    const internacion = await Internacion.findByPk(id_internacion, {
      include: [
        {
          model: Admision,
          include: [{ model: Paciente, attributes: ['id_paciente', 'nombre', 'apellido', 'dni', 'alergias_verificadas'] }]
        },
        {
          // Quién dio el alta (médico o administrador).
          model: Usuario,
          as: 'UsuarioAlta',
          include: [Medico, Enfermero, Recepcionista],
        }
      ]
    });

    if (!internacion) {
      return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });
    }

    const alergiasPaciente = await obtenerAlergiasPaciente(
      internacion.Admision && internacion.Admision.Paciente
        ? internacion.Admision.Paciente.id_paciente
        : null
    );
    const alergiasVerificadas = internacion.Admision && internacion.Admision.Paciente
      ? internacion.Admision.Paciente.alergias_verificadas
      : false;

    const { antecedentes, medicamentos, familiares } = await obtenerAntecedentesPaciente(
      internacion.Admision && internacion.Admision.Paciente
        ? internacion.Admision.Paciente.id_paciente
        : null
    );
    const antecedentesVerificados = internacion.Admision && internacion.Admision.Paciente
      ? internacion.Admision.Paciente.antecedentes_verificados
      : false;

    const evaluaciones = await EvaluacionEnfermeria.findAll({
      where: { id_internacion },
      include: [
        { model: CuidadoPaciente, as: 'Cuidado' },
        Enfermero,
        // Quién anuló la evaluación (trazabilidad).
        { model: Usuario, as: 'UsuarioAnulacion', include: [Medico, Enfermero, Recepcionista] },
      ],
      order: [['fecha_evaluacion', 'DESC']]
    });

    const partesMedicos = await ParteMedico.findAll({
      where: { id_internacion },
      include: [Medico, Diagnostico, Tratamiento],
      order: [['fecha', 'DESC']]
    });

    // Las indicaciones se filtran a través de su parte médico: la
    // internación se deriva de id_parte_medico → parte_medico.id_internacion.
    const indicaciones = await IndicacionEnfermeria.findAll({
      include: [
        Enfermero,
        { model: ParteMedico, where: { id_internacion }, required: true, include: [Medico] },
        // Quién anuló la indicación (trazabilidad).
        { model: Usuario, as: 'UsuarioAnulacion', include: [Medico, Enfermero, Recepcionista] },
      ],
      order: [['fecha_indicacion', 'DESC']]
    });

    const estudios = await Estudio.findAll({
      where: { id_internacion },
      include: [TipoEstudio, Medico],
      order: [['fecha_solicitud', 'DESC']],
    });

    res.render('internacion/historial', {
      internacion,
      evaluaciones,
      partesMedicos,
      indicaciones,
      estudios,
      alergiasPaciente,
      alergiasVerificadas,
      antecedentes,
      medicamentos,
      familiares,
      antecedentesVerificados,
      mensajeExito: req.query.mensajeExito || null,
      mensajeError: req.query.error || null,
      mainClass: ''
    });
  } catch (error) {
    console.error('Error al cargar el historial de enfermería:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno del servidor' });
  }
};

module.exports = {
  mostrarFormularioInternacion,
  crearInternacion,
  mostrarListaInternacion,
  mostrarFormularioAlta,
  darAltaInternacion,
  mostrarFormularioTraslado,
  trasladarInternacion,
  mostrarFormularioCancelacion,
  cancelarInternacion,
  mostrarHistorialEnfermeria,
};
