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

    res.render('enfermeria/panel', {
      mainClass: '',
      admisionesPendientes,
      indicaciones,
      indicacionesRealizadas,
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
      alergiasSeleccionadas,
      sinAlergias,
      contactosEmergencia,
      antecedentes,
      medicamentos,
      familiares,
      sinAntecedentes,
      mensajeExito: req.query.mensajeExito || null
    });

  } catch (error) {
    console.error('Error al cargar formulario de evaluación:', error);
    res.status(500).send('Error interno del servidor');
  }
};

// Actualiza el estado de alergias del paciente según lo cargado en la evaluación.
const sincronizarAlergiasPaciente = async (
  idPaciente,
  { sinAlergias, idsAlergias, idEnfermero, transaction }
) => {
  if (!idPaciente) return;
  if (!sinAlergias && (!idsAlergias || idsAlergias.length === 0)) return;

  const ahora = new Date();

  await Paciente.update(
    { alergias_verificadas: true, fecha_verificacion_alergias: ahora },
    { where: { id_paciente: idPaciente }, transaction }
  );

  // Desactivamos las alergias anteriores y volvemos a activar las seleccionadas.
  await PacienteAlergia.update(
    { estado: false },
    { where: { id_paciente: idPaciente, estado: true }, transaction }
  );

  if (!sinAlergias) {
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

      if (!creado) {
        await registro.update(
          { estado: true, fecha_registro: ahora, id_enfermero: idEnfermero },
          { transaction }
        );
      }
    }
  }
};

const aArray = (valor) => {
  if (Array.isArray(valor)) return valor;
  return valor === undefined || valor === null ? [] : [valor];
};

const limpiarTexto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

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

  if (!sinAntecedentes && !hayDatos) return;

  const ahora = new Date();

  await Paciente.update(
    { antecedentes_verificados: true, fecha_verificacion_antecedentes: ahora },
    { where: { id_paciente: idPaciente }, transaction }
  );

  // Los registros anteriores quedan inactivos y se cargan los nuevos.
  await Antecedente.update(
    { estado: false },
    { where: { id_paciente: idPaciente, estado: true }, transaction }
  );
  await MedicamentoPaciente.update(
    { estado: false },
    { where: { id_paciente: idPaciente, estado: true }, transaction }
  );
  await AntecedenteFamiliar.update(
    { estado: false },
    { where: { id_paciente: idPaciente, estado: true }, transaction }
  );

  if (!sinAntecedentes) {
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

        // El enfermero logueado queda como responsable de la evaluación.
        const id_enfermero = req.usuario && req.usuario.id_enfermero
            ? req.usuario.id_enfermero
            : 1;

        const internacion = await Internacion.findByPk(id_internacion, {
            include: [{ model: Admision, attributes: ['id_paciente'] }],
        });
        const idPaciente = internacion && internacion.Admision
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
                sintomas,
                presion_arterial: presion_arterial || null,
                frecuencia_cardiaca: frecuencia_cardiaca ? parseInt(frecuencia_cardiaca) : null,
                frecuencia_respiratoria: frecuencia_respiratoria ? parseInt(frecuencia_respiratoria) : null,
                temperatura: temperatura ? parseFloat(temperatura) : null,
                plan_cuidados: plan_cuidados,
                id_cuidado_paciente: id_cuidado_paciente,
                observaciones: 'Evaluación registrada.',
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

        res.redirect(`/internacion/historial/${id_internacion}`)

    }catch (error){
        console.error('Error al guardar la evaluación de enfermeria:', error);
        res.status(500).send('Ocurrio un error al intentar guardar los datos.')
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

module.exports = {
  mostrarPanelEnfermeria,
  mostrarFormularioEvaluacion,
  guardarEvaluacion,
  marcarIndicacionRealizada,
};