const Admision = require('../models/AdmisionModels');
const Paciente = require('../models/PacienteModels');
const TipoAdmision = require('../models/TipoAdmisionModels');
const Internacion = require('../models/InternacionModels');
const EvaluacionEnfermeria = require('../models/EvaluacionEnfermeriaModels');
const Enfermero = require('../models/EnfermeroModels');
const CuidadosPaciente = require('../models/CuidadosPacienteModels');
const IndicacionEnfermeria = require('../models/IndicacionEnfermeriaModels');
const ParteMedico = require('../models/ParteMedicoModels');
const Medico = require('../models/MedicoModels');
const Habitacion = require('../models/HabitacionModels');
const AsignacionCama = require('../models/AsignacionCamaModels');
const Cama = require('../models/CamaModels');
const Alergia = require('../models/AlergiaModels');
const PacienteAlergia = require('../models/PacienteAlergiaModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const sequelize = require('../config/db');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente } = require('../utils/antecedentes');

const mostrarPanelEnfermeria = async (req, res) => {
  try {
    // Buscamos todas las admisiones activas
    const admisiones = await Admision.findAll({
      where: { estado: true },
      include: [
        {
          model: Paciente,
          attributes: ['id_paciente', 'nombre', 'apellido', 'dni']
        },
        {
          model: TipoAdmision,
          attributes: ['nombre'] 
        },
        {
          model: Internacion,
          required: false // Trae la admisión incluso si no tiene internación
        }
      ]
    });

    // Filtramos dejando SOLO las admisiones que NO tienen internación
    const admisionesPendientes = admisiones.filter(adm => !adm.Internacion);

    // Indicaciones médicas que el enfermero todavía tiene que realizar.
    const indicaciones = await IndicacionEnfermeria.findAll({
      where: { estado: 'pendiente' },
      include: [
        {
          model: Internacion,
          required: true,
          where: { estado: true },
          include: [
            {
              model: Admision,
              include: [{ model: Paciente, attributes: ['nombre', 'apellido', 'dni'] }],
            },
            { model: Habitacion, attributes: ['nro_habitacion'] },
            {
              model: AsignacionCama,
              include: [{ model: Cama, attributes: ['numero_cama'] }],
            },
          ],
        },
        {
          model: ParteMedico,
          include: [{ model: Medico, attributes: ['nombre', 'apellido'] }],
        },
      ],
      order: [['fecha_indicacion', 'ASC']],
    });

    // Registro de indicaciones ya realizadas.
    const indicacionesRealizadas = await IndicacionEnfermeria.findAll({
      where: { estado: 'realizada' },
      include: [
        {
          model: Internacion,
          required: true,
          include: [
            {
              model: Admision,
              include: [{ model: Paciente, attributes: ['nombre', 'apellido', 'dni'] }],
            },
            { model: Habitacion, attributes: ['nro_habitacion'] },
            {
              model: AsignacionCama,
              include: [{ model: Cama, attributes: ['numero_cama'] }],
            },
          ],
        },
        {
          model: ParteMedico,
          include: [{ model: Medico, attributes: ['nombre', 'apellido'] }],
        },
        { model: Enfermero, attributes: ['nombre', 'apellido'] },
      ],
      order: [['fecha_realizacion', 'DESC']],
      limit: 20,
    });

    // Internaciones activas para registrar evaluaciones de seguimiento.
    const internacionesActivas = await Internacion.findAll({
      where: { estado: true },
      include: [
        {
          model: Admision,
          include: [{
            model: Paciente,
            attributes: ['id_paciente', 'nombre', 'apellido', 'dni'],
          }],
        },
        { model: Habitacion, attributes: ['nro_habitacion'] },
        {
          model: AsignacionCama,
          include: [{ model: Cama, attributes: ['numero_cama'] }],
        },
      ],
      order: [['fecha_ingreso', 'DESC']],
    });

    const idsInternaciones = internacionesActivas.map((i) => i.id_internacion);
    const evaluaciones = idsInternaciones.length > 0
      ? await EvaluacionEnfermeria.findAll({
          where: { id_internacion: idsInternaciones, estado: 'activa' },
          attributes: ['id_internacion', 'fecha_evaluacion'],
          order: [['fecha_evaluacion', 'DESC']],
        })
      : [];

    const ultimaEvaluacion = {};
    for (const evaluacion of evaluaciones) {
      if (!ultimaEvaluacion[evaluacion.id_internacion]) {
        ultimaEvaluacion[evaluacion.id_internacion] = evaluacion.fecha_evaluacion;
      }
    }

    res.render('enfermeria/panel', {
      mainClass: '',
      admisionesPendientes,
      indicaciones,
      indicacionesRealizadas,
      internacionesActivas,
      ultimaEvaluacion,
      mensajeExito: req.query.exito ? 'Indicación marcada como realizada.' : null,
    });
  } catch (error) {
    console.error('Error al cargar pacientes para enfermeria:', error);
    res.status(500).send('Error al cargar el panel de enfermería');
  }
};

const mostrarFormularioEvaluacion = async (req, res) => {
  try {
    const { id_internacion } = req.params;

    const internacion = await Internacion.findByPk(id_internacion, {
      include: [
        {
          model: Admision,
          include: [{
            model: Paciente,
            attributes: ['id_paciente', 'nombre', 'apellido', 'dni', 'fecha_nacimiento', 'alergias_verificadas', 'antecedentes_verificados']
          }]
        }
      ]
    });

    if (!internacion) return res.status(404).send('Internación no encontrada');

    if (!internacion.estado) {
      return res.status(400).send('No se puede registrar una evaluación en una internación dada de alta.');
    }

    // Buscamos el catálogo de cuidados
    const listaCuidados = await CuidadosPaciente.findAll();

    // Catálogo de alergias y las que ya tiene el paciente.
    const alergiasCatalogo = await Alergia.findAll({
      where: { estado: true },
      order: [['nombre', 'ASC']],
    });

    const paciente = internacion.Admision ? internacion.Admision.Paciente : null;
    const alergiasPaciente = await obtenerAlergiasPaciente(paciente ? paciente.id_paciente : null);
    const alergiasSeleccionadas = alergiasPaciente.map((a) => a.id_alergia);
    const sinAlergias = !!(
      paciente &&
      paciente.alergias_verificadas &&
      alergiasSeleccionadas.length === 0
    );

    const contactosEmergencia = paciente
      ? await ContactoEmergencia.findAll({ where: { id_paciente: paciente.id_paciente } })
      : [];

    const { antecedentes, medicamentos, familiares } = await obtenerAntecedentesPaciente(
      paciente ? paciente.id_paciente : null
    );

    const sinAntecedentes = !!(
      paciente &&
      paciente.antecedentes_verificados &&
      antecedentes.length === 0 &&
      medicamentos.length === 0 &&
      familiares.length === 0
    );

    // Pasamos la lista a la vista
    res.render('enfermeria/evaluacion', {
      mainClass: '',
      internacion,
      listaCuidados,
      alergiasCatalogo,
      alergiasPaciente,
      alergiasSeleccionadas,
      sinAlergias,
      contactosEmergencia,
      antecedentes,
      medicamentos,
      familiares,
      sinAntecedentes,
      mensajeExito: req.query.mensajeExito || null,
      mensajeError: req.query.error || null
    });

  } catch (error) {
    console.error('Error al cargar formulario de evaluación:', error);
    res.status(500).send('Error interno del servidor');
  }
};

// Agrega/verifica alergias sin borrar las que ya existen.
const sincronizarAlergiasPaciente = async (
  idPaciente,
  { sinAlergias, idsAlergias, idEnfermero, transaction }
) => {
  if (!idPaciente) return;

  const ahora = new Date();

  if (sinAlergias) {
    // Solo se confirma "sin alergias" si no hay ninguna activa.
    const activas = await PacienteAlergia.count({
      where: { id_paciente: idPaciente, estado: true },
      transaction,
    });

    if (activas === 0) {
      await Paciente.update(
        { alergias_verificadas: true, fecha_verificacion_alergias: ahora },
        { where: { id_paciente: idPaciente }, transaction }
      );
    }
    return;
  }

  if (!idsAlergias || idsAlergias.length === 0) return;

  await Paciente.update(
    { alergias_verificadas: true, fecha_verificacion_alergias: ahora },
    { where: { id_paciente: idPaciente }, transaction }
  );

  // Suma las seleccionadas; las existentes no se modifican ni se eliminan.
  for (const idAlergia of idsAlergias) {
    const [registro, creado] = await PacienteAlergia.findOrCreate({
      where: { id_paciente: idPaciente, id_alergia: idAlergia },
      defaults: {
        id_paciente: idPaciente,
        id_alergia: idAlergia,
        estado: true,
        fecha_registro: ahora,
        id_enfermero: idEnfermero,
      },
      transaction,
    });

    if (!creado && !registro.estado) {
      await registro.update(
        { estado: true, fecha_registro: ahora, id_enfermero: idEnfermero },
        { transaction }
      );
    }
  }
};

const aArray = (valor) => {
  if (Array.isArray(valor)) return valor;
  return valor === undefined || valor === null ? [] : [valor];
};

const limpiarTexto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// Valida los datos mínimos de una evaluación de enfermería.
const validarEvaluacion = (body) => {
  const errores = [];

  if (!limpiarTexto(body.sintomas)) {
    errores.push('El motivo o los síntomas son obligatorios.');
  }

  if (!body.id_cuidado_paciente) {
    errores.push('Seleccioná un cuidado del catálogo.');
  }

  if (!limpiarTexto(body.plan_cuidados)) {
    errores.push('El plan de cuidados es obligatorio.');
  }

  const numericos = [
    ['frecuencia_cardiaca', 'La frecuencia cardíaca', 0, 300],
    ['frecuencia_respiratoria', 'La frecuencia respiratoria', 0, 100],
    ['temperatura', 'La temperatura', 30, 45],
  ];

  for (const [campo, etiqueta, min, max] of numericos) {
    const valor = body[campo];
    if (valor === undefined || valor === null || String(valor).trim() === '') continue;

    const numero = Number(valor);
    if (!Number.isFinite(numero) || numero < min || numero > max) {
      errores.push(`${etiqueta} debe ser un número entre ${min} y ${max}.`);
    }
  }

  if (
    body.presion_arterial &&
    String(body.presion_arterial).trim() !== '' &&
    !/^\d{2,3}\/\d{2,3}$/.test(String(body.presion_arterial).trim())
  ) {
    errores.push('La presión arterial debe tener el formato 120/80.');
  }

  return errores;
};

const construirAntecedentes = (body) => {
  const tipos = aArray(body.antecedente_tipo);
  const descripciones = aArray(body.antecedente_descripcion);
  const fechas = aArray(body.antecedente_fecha);
  const observaciones = aArray(body.antecedente_observaciones);
  const filas = [];

  for (let i = 0; i < descripciones.length; i++) {
    const descripcion = limpiarTexto(descripciones[i]);
    if (!descripcion) continue;
    const tipo = ['Enfermedad', 'Cirugía', 'Otro'].includes(tipos[i]) ? tipos[i] : 'Enfermedad';
    filas.push({
      tipo,
      descripcion,
      fecha: fechas[i] || null,
      observaciones: limpiarTexto(observaciones[i]) || null,
    });
  }

  return filas;
};

const construirMedicamentos = (body) => {
  const nombres = aArray(body.medicamento_nombre);
  const dosis = aArray(body.medicamento_dosis);
  const frecuencias = aArray(body.medicamento_frecuencia);
  const fechasInicio = aArray(body.medicamento_fecha_inicio);
  const filas = [];

  for (let i = 0; i < nombres.length; i++) {
    const nombre = limpiarTexto(nombres[i]);
    if (!nombre) continue;
    filas.push({
      nombre,
      dosis: limpiarTexto(dosis[i]) || null,
      frecuencia: limpiarTexto(frecuencias[i]) || null,
      fecha_inicio: fechasInicio[i] || null,
    });
  }

  return filas;
};

const construirFamiliares = (body) => {
  const familiares = aArray(body.familiar_parentesco);
  const enfermedades = aArray(body.familiar_enfermedad);
  const observaciones = aArray(body.familiar_observaciones);
  const filas = [];

  for (let i = 0; i < familiares.length; i++) {
    const familiar = limpiarTexto(familiares[i]);
    const enfermedad = limpiarTexto(enfermedades[i]);
    if (!familiar || !enfermedad) continue;
    filas.push({
      familiar,
      enfermedad,
      observaciones: limpiarTexto(observaciones[i]) || null,
    });
  }

  return filas;
};

const sincronizarAntecedentesPaciente = async (idPaciente, body, idEnfermero, transaction) => {
  if (!idPaciente) return;

  const sinAntecedentes = !!body.sin_antecedentes;
  const antecedentes = construirAntecedentes(body);
  const medicamentos = construirMedicamentos(body);
  const familiares = construirFamiliares(body);
  const hayDatos = antecedentes.length > 0 || medicamentos.length > 0 || familiares.length > 0;

  const ahora = new Date();

  if (sinAntecedentes) {
    // Solo se confirma "sin antecedentes" si no hay registros activos.
    const [totalAntecedentes, totalMedicamentos, totalFamiliares] = await Promise.all([
      Antecedente.count({ where: { id_paciente: idPaciente, estado: true }, transaction }),
      MedicamentoPaciente.count({ where: { id_paciente: idPaciente, estado: true }, transaction }),
      AntecedenteFamiliar.count({ where: { id_paciente: idPaciente, estado: true }, transaction }),
    ]);

    if (totalAntecedentes === 0 && totalMedicamentos === 0 && totalFamiliares === 0) {
      await Paciente.update(
        { antecedentes_verificados: true, fecha_verificacion_antecedentes: ahora },
        { where: { id_paciente: idPaciente }, transaction }
      );
    }
    return;
  }

  if (!hayDatos) return;

  await Paciente.update(
    { antecedentes_verificados: true, fecha_verificacion_antecedentes: ahora },
    { where: { id_paciente: idPaciente }, transaction }
  );

  // Suma los registros nuevos; los existentes no se modifican ni se eliminan.
  if (antecedentes.length > 0) {
    await Antecedente.bulkCreate(
      antecedentes.map((a) => ({
        ...a,
        id_paciente: idPaciente,
        id_enfermero: idEnfermero,
        estado: true,
        fecha_registro: ahora,
      })),
      { transaction }
    );
  }

  if (medicamentos.length > 0) {
    await MedicamentoPaciente.bulkCreate(
      medicamentos.map((m) => ({
        ...m,
        id_paciente: idPaciente,
        id_enfermero: idEnfermero,
        estado: true,
        fecha_registro: ahora,
      })),
      { transaction }
    );
  }

  if (familiares.length > 0) {
    await AntecedenteFamiliar.bulkCreate(
      familiares.map((f) => ({
        ...f,
        id_paciente: idPaciente,
        id_enfermero: idEnfermero,
        estado: true,
        fecha_registro: ahora,
      })),
      { transaction }
    );
  }
};

const guardarEvaluacion = async (req, res) => {
    try{
        const {id_internacion} = req.params;
        const{
            sintomas,
            presion_arterial,
            frecuencia_cardiaca,
            frecuencia_respiratoria,
            temperatura,
            plan_cuidados,
            id_cuidado_paciente,
            sin_alergias,
            alergias

        }= req.body;

        const internacion = await Internacion.findByPk(id_internacion, {
            include: [{ model: Admision, attributes: ['id_paciente'] }],
        });

        if (!internacion) {
            return res.status(404).send('Internación no encontrada');
        }

        if (!internacion.estado) {
            return res.status(400).send('No se puede registrar una evaluación en una internación dada de alta.');
        }

        const errores = validarEvaluacion(req.body);
        if (errores.length > 0) {
            return res.status(400).send(errores.join(' '));
        }

        const cuidado = await CuidadosPaciente.findByPk(id_cuidado_paciente);
        if (!cuidado) {
            return res.status(400).send('El cuidado seleccionado no existe.');
        }

        // El enfermero logueado queda como responsable de la evaluación.
        const id_enfermero = req.usuario && req.usuario.id_enfermero
            ? req.usuario.id_enfermero
            : 1;

        const idPaciente = internacion.Admision
            ? internacion.Admision.id_paciente
            : null;

        const sinAlergias = !!sin_alergias;
        const idsAlergias = []
            .concat(alergias || [])
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0);

        await sequelize.transaction(async (transaction) => {
            await EvaluacionEnfermeria.create({
                id_internacion,
                sintomas: limpiarTexto(sintomas),
                presion_arterial: limpiarTexto(presion_arterial) || null,
                frecuencia_cardiaca: frecuencia_cardiaca !== '' && frecuencia_cardiaca != null
                    ? parseInt(frecuencia_cardiaca, 10)
                    : null,
                frecuencia_respiratoria: frecuencia_respiratoria !== '' && frecuencia_respiratoria != null
                    ? parseInt(frecuencia_respiratoria, 10)
                    : null,
                temperatura: temperatura !== '' && temperatura != null
                    ? parseFloat(temperatura)
                    : null,
                plan_cuidados: limpiarTexto(plan_cuidados),
                id_cuidado_paciente,
                observaciones: limpiarTexto(req.body.observaciones) || 'Evaluación registrada.',
                id_enfermero,
                fecha_evaluacion: new Date()
            }, { transaction });

            await sincronizarAlergiasPaciente(idPaciente, {
                sinAlergias,
                idsAlergias,
                idEnfermero: id_enfermero,
                transaction,
            });

            await sincronizarAntecedentesPaciente(idPaciente, req.body, id_enfermero, transaction);
        });

        res.redirect(`/internacion/historial/${id_internacion}?mensajeExito=${encodeURIComponent('Evaluación registrada correctamente.')}`);

    }catch (error){
        console.error('Error al guardar la evaluación de enfermeria:', error);
        res.status(500).send('Ocurrio un error al intentar guardar los datos.')
    }
};

// Carga los datos que necesita el formulario de edición de una evaluación.
const cargarDatosEdicionEvaluacion = async (idInternacion) => {
    const listaCuidados = await CuidadosPaciente.findAll();
    const internacion = await Internacion.findByPk(idInternacion, {
        include: [{
            model: Admision,
            include: [{ model: Paciente, attributes: ['nombre', 'apellido', 'dni'] }],
        }],
    });
    return { listaCuidados, internacion };
};

const mostrarFormularioEdicionEvaluacion = async (req, res) => {
    try {
        const evaluacion = await EvaluacionEnfermeria.findByPk(req.params.id);
        if (!evaluacion) return res.status(404).send('Evaluación no encontrada');

        if (evaluacion.estado === 'anulada') {
            return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('La evaluación está anulada.')}`);
        }

        const { listaCuidados, internacion } = await cargarDatosEdicionEvaluacion(evaluacion.id_internacion);

        res.render('enfermeria/editar-evaluacion', {
            mainClass: '',
            evaluacion,
            internacion,
            listaCuidados,
            valores: null,
            error: null,
        });
    } catch (error) {
        console.error('Error al mostrar la edición de la evaluación:', error);
        res.status(500).send('Error al mostrar la edición de la evaluación');
    }
};

const actualizarEvaluacion = async (req, res) => {
    try {
        const evaluacion = await EvaluacionEnfermeria.findByPk(req.params.id);
        if (!evaluacion) return res.status(404).send('Evaluación no encontrada');

        if (evaluacion.estado === 'anulada') {
            return res.status(400).send('No se puede editar una evaluación anulada.');
        }

        const { listaCuidados, internacion } = await cargarDatosEdicionEvaluacion(evaluacion.id_internacion);
        const errores = validarEvaluacion(req.body);

        if (errores.length > 0) {
            return res.status(400).render('enfermeria/editar-evaluacion', {
                mainClass: '',
                evaluacion,
                internacion,
                listaCuidados,
                valores: req.body,
                error: errores.join(' '),
            });
        }

        const cuidado = await CuidadosPaciente.findByPk(req.body.id_cuidado_paciente);
        if (!cuidado) {
            return res.status(400).render('enfermeria/editar-evaluacion', {
                mainClass: '',
                evaluacion,
                internacion,
                listaCuidados,
                valores: req.body,
                error: 'El cuidado seleccionado no existe.',
            });
        }

        await evaluacion.update({
            sintomas: limpiarTexto(req.body.sintomas),
            presion_arterial: limpiarTexto(req.body.presion_arterial) || null,
            frecuencia_cardiaca: req.body.frecuencia_cardiaca !== '' && req.body.frecuencia_cardiaca != null
                ? parseInt(req.body.frecuencia_cardiaca, 10)
                : null,
            frecuencia_respiratoria: req.body.frecuencia_respiratoria !== '' && req.body.frecuencia_respiratoria != null
                ? parseInt(req.body.frecuencia_respiratoria, 10)
                : null,
            temperatura: req.body.temperatura !== '' && req.body.temperatura != null
                ? parseFloat(req.body.temperatura)
                : null,
            plan_cuidados: limpiarTexto(req.body.plan_cuidados),
            id_cuidado_paciente: req.body.id_cuidado_paciente,
            observaciones: limpiarTexto(req.body.observaciones) || evaluacion.observaciones,
            fecha_actualizacion: new Date(),
        });

        res.redirect(`/internacion/historial/${evaluacion.id_internacion}?mensajeExito=${encodeURIComponent('Evaluación actualizada correctamente.')}`);
    } catch (error) {
        console.error('Error al actualizar la evaluación:', error);
        res.status(500).send('Error al actualizar la evaluación');
    }
};

const anularEvaluacion = async (req, res) => {
    try {
        const evaluacion = await EvaluacionEnfermeria.findByPk(req.params.id);
        if (!evaluacion) return res.status(404).send('Evaluación no encontrada');

        if (evaluacion.estado !== 'anulada') {
            await evaluacion.update({
                estado: 'anulada',
                motivo_anulacion: limpiarTexto(req.body.motivo_anulacion) || null,
                fecha_anulacion: new Date(),
            });
        }

        res.redirect(`/internacion/historial/${evaluacion.id_internacion}?mensajeExito=${encodeURIComponent('Evaluación anulada.')}`);
    } catch (error) {
        console.error('Error al anular la evaluación:', error);
        res.status(500).send('Error al anular la evaluación');
    }
};

// Marca una indicación médica como realizada por el enfermero logueado.
const marcarIndicacionRealizada = async (req, res) => {
  try {
    const { id } = req.params;

    const indicacion = await IndicacionEnfermeria.findByPk(id);
    if (!indicacion) return res.status(404).send('Indicación no encontrada');

    if (indicacion.estado === 'pendiente') {
      const idEnfermero =
        req.usuario && req.usuario.id_enfermero ? req.usuario.id_enfermero : null;

      await indicacion.update({
        estado: 'realizada',
        fecha_realizacion: new Date(),
        id_enfermero: idEnfermero,
      });
    }

    res.redirect('/enfermero?exito=1');
  } catch (error) {
    console.error('Error al marcar la indicación como realizada:', error);
    res.status(500).send('Error al actualizar la indicación');
  }
};

// Deshace la realización de una indicación marcada por error.
const deshacerIndicacionRealizada = async (req, res) => {
  try {
    const { id } = req.params;
    const indicacion = await IndicacionEnfermeria.findByPk(id);
    if (!indicacion) return res.status(404).send('Indicación no encontrada');

    if (indicacion.estado === 'realizada') {
      await indicacion.update({
        estado: 'pendiente',
        fecha_realizacion: null,
        id_enfermero: null,
      });
    }

    res.redirect('/enfermero?exito=1');
  } catch (error) {
    console.error('Error al deshacer la indicación:', error);
    res.status(500).send('Error al deshacer la indicación');
  }
};

module.exports = {
  mostrarPanelEnfermeria,
  mostrarFormularioEvaluacion,
  guardarEvaluacion,
  mostrarFormularioEdicionEvaluacion,
  actualizarEvaluacion,
  anularEvaluacion,
  marcarIndicacionRealizada,
  deshacerIndicacionRealizada,
};