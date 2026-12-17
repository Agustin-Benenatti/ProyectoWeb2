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
const Parentesco = require('../models/ParentescoModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const sequelize = require('../config/db');
const { Op } = require('sequelize');
const { obtenerAlergiasPaciente } = require('../utils/alergias');
const { obtenerAntecedentesPaciente, catalogoMedicamento, catalogoParentesco, catalogoDiagnostico } = require('../utils/antecedentes');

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
        }
      ]
    });

    // Internaciones de esas admisiones (una admisión puede tener más de una).
    const internacionesAdmisiones = admisiones.length > 0
      ? await Internacion.findAll({
          where: { id_admision: admisiones.map((adm) => adm.id_admision) },
          attributes: ['id_internacion', 'id_admision', 'estado', 'fecha_salida', 'motivo_cancelacion'],
        })
      : [];

    const internacionesPorAdmision = new Map();
    for (const internacion of internacionesAdmisiones) {
      const lista = internacionesPorAdmision.get(internacion.id_admision) || [];
      lista.push(internacion);
      internacionesPorAdmision.set(internacion.id_admision, lista);
    }

    // Dejamos las admisiones sin internación activa: sin internación o con la
    // internación anterior cancelada (se puede volver a asignar cama). El alta
    // médica (fecha_salida sin motivo de cancelación) exige una admisión nueva.
    const admisionesPendientes = admisiones.filter((adm) => {
      const internaciones = internacionesPorAdmision.get(adm.id_admision) || [];
      if (internaciones.some((int) => int.estado === true)) return false;
      return internaciones.length === 0 ||
        internaciones.some((int) => int.estado === false && int.motivo_cancelacion);
    });

    // Indicaciones médicas que el enfermero todavía tiene que realizar. La
    // internación se obtiene a través del parte médico de la indicación.
    const indicaciones = await IndicacionEnfermeria.findAll({
      where: { estado: 'pendiente' },
      include: [
        {
          model: ParteMedico,
          required: true,
          include: [
            { model: Medico, attributes: ['nombre', 'apellido'] },
            {
              model: Internacion,
              required: true,
              where: { estado: true },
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
            },
          ],
        },
      ],
      order: [['fecha_indicacion', 'ASC']],
    });

    // Registro de indicaciones ya realizadas. Se incluyen las deshechas para
    // no perder la evidencia de lo que ya se llegó a realizar.
    const indicacionesRealizadas = await IndicacionEnfermeria.findAll({
      where: {
        [Op.or]: [
          { estado: 'realizada' },
          { fecha_deshacer: { [Op.ne]: null } },
        ],
      },
      include: [
        {
          model: ParteMedico,
          required: true,
          include: [
            { model: Medico, attributes: ['nombre', 'apellido'] },
            {
              model: Internacion,
              required: true,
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
            },
          ],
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
      mensajeExito: req.query.mensaje || (req.query.exito ? 'Indicación marcada como realizada.' : null),
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al cargar pacientes para enfermeria:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el panel de enfermería' });
  }
};

// Reúne los datos que necesita el formulario de evaluación de enfermería.
const cargarDatosFormularioEvaluacion = async (idInternacion) => {
    const internacion = await Internacion.findByPk(idInternacion, {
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

    if (!internacion) return null;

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
      ? await ContactoEmergencia.findAll({ where: { id_paciente: paciente.id_paciente }, include: [{ model: Parentesco, as: 'Parentesco' }] })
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

    return {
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
    };
};

const mostrarFormularioEvaluacion = async (req, res) => {
  try {
    const { id_internacion } = req.params;

    const datos = await cargarDatosFormularioEvaluacion(id_internacion);

    if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

    if (!datos.internacion.estado) {
      return res.redirect(
        `/internacion/historial/${id_internacion}?mensajeError=${encodeURIComponent('No se puede registrar una evaluación en una internación dada de alta.')}`
      );
    }

    // Pasamos la lista a la vista
    res.render('enfermeria/evaluacion', {
      mainClass: '',
      ...datos,
      valores: null,
      alergiasElegidas: [],
      valoresFilas: null,
      mensajeExito: req.query.mensajeExito || null,
      mensajeError: req.query.error || null
    });

  } catch (error) {
    console.error('Error al cargar formulario de evaluación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno del servidor' });
  }
};

// Agrega/verifica alergias sin borrar las que ya existen. Devuelve advertencias
// para mostrarle al usuario.
const sincronizarAlergiasPaciente = async (
  idPaciente,
  { sinAlergias, idsAlergias, nombresAlergias, idEnfermero, transaction }
) => {
  const advertencias = [];
  if (!idPaciente) return advertencias;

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
    } else {
      advertencias.push('El paciente tiene alergias registradas; no se marcó "sin alergias".');
    }
    return advertencias;
  }

  if (!idsAlergias || idsAlergias.length === 0) return advertencias;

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

    // Una alergia dada de baja no se reactiva desde enfermería: solo se avisa.
    if (!creado && !registro.estado) {
      const nombre = (nombresAlergias && nombresAlergias[idAlergia]) || `#${idAlergia}`;
      advertencias.push(
        `La alergia ${nombre} ya estaba registrada y dada de baja; pedile a recepción que la reactive.`
      );
    }
  }

  return advertencias;
};

const aArray = (valor) => {
  if (Array.isArray(valor)) return valor;
  return valor === undefined || valor === null ? [] : [valor];
};

const limpiarTexto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// Valida los datos de una evaluación de enfermería y devuelve también los
// valores ya parseados, para validar y guardar exactamente lo mismo.
const validarEvaluacion = (body) => {
  const errores = [];
  const valores = {};

  const sintomas = limpiarTexto(body.sintomas);
  if (!sintomas) {
    errores.push('El motivo o los síntomas son obligatorios.');
  } else if (sintomas.length > 255) {
    errores.push('El motivo o los síntomas no pueden superar los 255 caracteres.');
  }
  valores.sintomas = sintomas;

  if (!body.id_cuidado_paciente) {
    errores.push('Seleccioná un cuidado del catálogo.');
  }

  const planCuidados = limpiarTexto(body.plan_cuidados);
  if (!planCuidados) {
    errores.push('El plan de cuidados es obligatorio.');
  } else if (planCuidados.length > 255) {
    errores.push('El plan de cuidados no puede superar los 255 caracteres.');
  }
  valores.plan_cuidados = planCuidados;

  const observaciones = limpiarTexto(body.observaciones);
  if (observaciones.length > 255) {
    errores.push('Las observaciones no pueden superar los 255 caracteres.');
  }
  valores.observaciones = observaciones;

  // Presión arterial opcional: formato 120/80, sistólica > diastólica.
  const presion = limpiarTexto(body.presion_arterial);
  if (presion) {
    const partes = /^(\d{2,3})\/(\d{2,3})$/.exec(presion);
    if (!partes) {
      errores.push('La presión arterial debe tener el formato 120/80.');
    } else {
      const sistolica = Number(partes[1]);
      const diastolica = Number(partes[2]);
      if (sistolica < 40 || sistolica > 300) {
        errores.push('La presión sistólica debe estar entre 40 y 300.');
      }
      if (diastolica < 20 || diastolica > 200) {
        errores.push('La presión diastólica debe estar entre 20 y 200.');
      }
      if (sistolica <= diastolica) {
        errores.push('La presión sistólica debe ser mayor que la diastólica (ej. 120/80).');
      }
    }
  }
  valores.presion_arterial = presion || null;

  // Signos vitales opcionales: solo enteros sin notación científica.
  const enteros = [
    ['frecuencia_cardiaca', 'La frecuencia cardíaca', 20, 250],
    ['frecuencia_respiratoria', 'La frecuencia respiratoria', 5, 80],
  ];

  for (const [campo, etiqueta, min, max] of enteros) {
    const texto = body[campo] === undefined || body[campo] === null
      ? ''
      : String(body[campo]).trim();

    if (texto === '') {
      valores[campo] = null;
      continue;
    }

    const numero = /^\d+$/.test(texto) ? Number(texto) : NaN;
    if (!Number.isInteger(numero) || numero < min || numero > max) {
      errores.push(`${etiqueta} debe ser un número entero entre ${min} y ${max}.`);
      valores[campo] = null;
    } else {
      valores[campo] = numero;
    }
  }

  const temperaturaTexto = body.temperatura === undefined || body.temperatura === null
    ? ''
    : String(body.temperatura).trim();

  if (temperaturaTexto === '') {
    valores.temperatura = null;
  } else {
    const numero = /^\d{1,2}(\.\d{1,2})?$/.test(temperaturaTexto) ? Number(temperaturaTexto) : NaN;
    if (!Number.isFinite(numero) || numero < 30 || numero > 45) {
      errores.push('La temperatura debe ser un número entre 30 y 45 (por ejemplo 36.5).');
      valores.temperatura = null;
    } else {
      valores.temperatura = numero;
    }
  }

  return { errores, valores };
};

// Parsea una fecha de los bloques de antecedentes (AAAA-MM-DD). Devuelve la
// fecha tal como se validó o un error si es inválida o futura (hoy se permite).
const parsearFecha = (valor, etiqueta) => {
  const texto = limpiarTexto(valor);
  if (!texto) return { fecha: null };

  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  const anio = partes ? Number(partes[1]) : 0;
  const mes = partes ? Number(partes[2]) - 1 : 0;
  const dia = partes ? Number(partes[3]) : 0;
  const fecha = partes ? new Date(anio, mes, dia) : null;

  const valida = !!fecha && !Number.isNaN(fecha.getTime())
    && fecha.getFullYear() === anio
    && fecha.getMonth() === mes
    && fecha.getDate() === dia;

  if (!valida) {
    return { error: `${etiqueta} no es una fecha válida.` };
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (fecha > hoy) {
    return { error: `${etiqueta} no puede ser una fecha futura.` };
  }

  // Se guarda exactamente lo que se validó.
  return { fecha: texto };
};

const construirAntecedentes = (body) => {
  const tipos = aArray(body.antecedente_tipo);
  const descripciones = aArray(body.antecedente_descripcion);
  const fechas = aArray(body.antecedente_fecha);
  const observaciones = aArray(body.antecedente_observaciones);
  const filas = [];
  const errores = [];

  for (let i = 0; i < descripciones.length; i++) {
    const descripcion = limpiarTexto(descripciones[i]);
    if (!descripcion) continue;
    const tipo = ['Enfermedad', 'Cirugía', 'Otro'].includes(tipos[i]) ? tipos[i] : 'Enfermedad';
    const resultadoFecha = parsearFecha(fechas[i], `La fecha del antecedente "${descripcion}"`);
    if (resultadoFecha.error) {
      errores.push(resultadoFecha.error);
      continue;
    }
    filas.push({
      tipo,
      descripcion,
      fecha: resultadoFecha.fecha,
      observaciones: limpiarTexto(observaciones[i]) || null,
    });
  }

  return { filas, errores };
};

const construirMedicamentos = (body) => {
  const nombres = aArray(body.medicamento_nombre);
  const dosis = aArray(body.medicamento_dosis);
  const frecuencias = aArray(body.medicamento_frecuencia);
  const fechasInicio = aArray(body.medicamento_fecha_inicio);
  const filas = [];
  const errores = [];

  for (let i = 0; i < nombres.length; i++) {
    const nombre = limpiarTexto(nombres[i]);
    if (!nombre) continue;
    const resultadoFecha = parsearFecha(fechasInicio[i], `La fecha de inicio del medicamento "${nombre}"`);
    if (resultadoFecha.error) {
      errores.push(resultadoFecha.error);
      continue;
    }
    filas.push({
      nombre,
      dosis: limpiarTexto(dosis[i]) || null,
      frecuencia: limpiarTexto(frecuencias[i]) || null,
      fecha_inicio: resultadoFecha.fecha,
    });
  }

  return { filas, errores };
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

  return { filas, errores: [] };
};

// Valida los bloques opcionales de la ficha (fechas de antecedentes y medicamentos).
const validarExtrasFicha = (body) => {
  const antecedentes = construirAntecedentes(body);
  const medicamentos = construirMedicamentos(body);
  const familiares = construirFamiliares(body);

  return {
    errores: [...antecedentes.errores, ...medicamentos.errores, ...familiares.errores],
    antecedentes: antecedentes.filas,
    medicamentos: medicamentos.filas,
    familiares: familiares.filas,
  };
};

// Verifica que cada alergia elegida exista en el catálogo antes de guardar.
const validarAlergiasSeleccionadas = async (idsCrudos) => {
  const errores = [];
  const ids = [];
  const nombres = {};

  for (const crudo of aArray(idsCrudos)) {
    const texto = limpiarTexto(String(crudo));
    const id = /^\d+$/.test(texto) ? Number(texto) : NaN;
    if (!Number.isInteger(id) || id <= 0) {
      errores.push(`La alergia seleccionada "${texto}" no es válida.`);
      continue;
    }
    ids.push(id);
  }

  const unicos = [...new Set(ids)];
  if (unicos.length > 0) {
    const alergias = await Alergia.findAll({ where: { id_alergia: unicos } });
    for (const alergia of alergias) {
      nombres[alergia.id_alergia] = alergia.nombre;
    }
  }

  for (const id of unicos) {
    if (!nombres[id]) {
      errores.push(`La alergia seleccionada (id ${id}) no existe en el catálogo.`);
    }
  }

  return { errores, ids: unicos, nombres };
};

// Agrega los antecedentes nuevos sin tocar los existentes. Recibe los datos ya
// validados y parseados por validarExtrasFicha.
const sincronizarAntecedentesPaciente = async (
  idPaciente,
  { sinAntecedentes, antecedentes, medicamentos, familiares },
  idEnfermero,
  transaction
) => {
  if (!idPaciente) return;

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
  // 3FN: los textos se resuelven contra sus catálogos (una sola fuente de
  // verdad) y acá solo se guardan las FK.
  if (antecedentes.length > 0) {
    const filas = await Promise.all(
      antecedentes.map(async (a) => {
        const diagnostico = await catalogoDiagnostico(a.descripcion, transaction);
        return {
          id_paciente: idPaciente,
          tipo: a.tipo,
          id_diagnostico: diagnostico.id_diagnostico,
          fecha: a.fecha || null,
          observaciones: a.observaciones || null,
          id_enfermero: idEnfermero,
          estado: true,
          fecha_registro: ahora,
        };
      })
    );
    await Antecedente.bulkCreate(filas, { transaction });
  }

  if (medicamentos.length > 0) {
    const filas = await Promise.all(
      medicamentos.map(async (m) => {
        const medicamento = await catalogoMedicamento(m.nombre, transaction);
        return {
          id_paciente: idPaciente,
          id_medicamento: medicamento.id_medicamento,
          dosis: m.dosis || null,
          frecuencia: m.frecuencia || null,
          fecha_inicio: m.fecha_inicio || null,
          id_enfermero: idEnfermero,
          estado: true,
          fecha_registro: ahora,
        };
      })
    );
    await MedicamentoPaciente.bulkCreate(filas, { transaction });
  }

  if (familiares.length > 0) {
    const filas = await Promise.all(
      familiares.map(async (f) => {
        const parentesco = await catalogoParentesco(f.familiar, transaction);
        const diagnostico = await catalogoDiagnostico(f.enfermedad, transaction);
        return {
          id_paciente: idPaciente,
          id_parentesco: parentesco.id_parentesco,
          id_diagnostico: diagnostico.id_diagnostico,
          observaciones: f.observaciones || null,
          id_enfermero: idEnfermero,
          estado: true,
          fecha_registro: ahora,
        };
      })
    );
    await AntecedenteFamiliar.bulkCreate(filas, { transaction });
  }
};

// Vuelve a mostrar el formulario de evaluación con los datos ya cargados,
// lo que escribió el usuario y un mensaje de error.
const reRenderFormularioEvaluacion = async (req, res, mensajeError) => {
    try {
        const datos = await cargarDatosFormularioEvaluacion(req.params.id_internacion);
        if (!datos) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });

        // Las alergias elegidas que existan en el catálogo se vuelven a mostrar.
        const alergiasElegidas = [];
        const idsElegidos = aArray(req.body.alergias).map((id) => Number(id));
        for (const id of idsElegidos) {
            const alergia = datos.alergiasCatalogo.find((a) => a.id_alergia === id);
            if (alergia) alergiasElegidas.push({ id, nombre: `${alergia.nombre} (${alergia.tipo})` });
        }

        return res.status(400).render('enfermeria/evaluacion', {
            mainClass: '',
            ...datos,
            valores: req.body,
            alergiasElegidas,
            valoresFilas: {
                antecedentes: construirAntecedentes(req.body).filas,
                medicamentos: construirMedicamentos(req.body).filas,
                familiares: construirFamiliares(req.body).filas,
            },
            mensajeExito: null,
            mensajeError,
        });
    } catch (error) {
        console.error('Error al volver a mostrar el formulario de evaluación:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno del servidor' });
    }
};

const guardarEvaluacion = async (req, res) => {
    try{
        const {id_internacion} = req.params;

        const internacion = await Internacion.findByPk(id_internacion, {
            include: [{ model: Admision, attributes: ['id_paciente'] }],
        });

        if (!internacion) {
            return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Internación no encontrada' });
        }

        if (!internacion.estado) {
            return res.redirect(
        `/internacion/historial/${id_internacion}?mensajeError=${encodeURIComponent('No se puede registrar una evaluación en una internación dada de alta.')}`
      );
        }

        // La evaluación pertenece al enfermero de la sesión: sin perfil de
        // enfermero no se guarda nada (nunca se firma como otro enfermero).
        const id_enfermero = req.usuario && req.usuario.id_enfermero
            ? req.usuario.id_enfermero
            : null;

        if (!id_enfermero) {
            return reRenderFormularioEvaluacion(
                req,
                res,
                'Tu usuario no tiene un perfil de enfermero asociado; la evaluación no se guardó.'
            );
        }

        const { errores, valores } = validarEvaluacion(req.body);

        // Bloques opcionales de la ficha: fechas válidas y no futuras.
        const extras = validarExtrasFicha(req.body);
        errores.push(...extras.errores);

        // Las alergias elegidas deben existir en el catálogo.
        const validacionAlergias = await validarAlergiasSeleccionadas(aArray(req.body.alergias));
        errores.push(...validacionAlergias.errores);

        if (errores.length > 0) {
            return reRenderFormularioEvaluacion(req, res, errores.join(' '));
        }

        const cuidado = await CuidadosPaciente.findByPk(req.body.id_cuidado_paciente);
        if (!cuidado) {
            return reRenderFormularioEvaluacion(req, res, 'El cuidado seleccionado no existe.');
        }

        const idPaciente = internacion.Admision
            ? internacion.Admision.id_paciente
            : null;

        const sinAlergias = !!req.body.sin_alergias;

        let advertencias = [];
        await sequelize.transaction(async (transaction) => {
            await EvaluacionEnfermeria.create({
                id_internacion,
                sintomas: valores.sintomas,
                presion_arterial: valores.presion_arterial,
                frecuencia_cardiaca: valores.frecuencia_cardiaca,
                frecuencia_respiratoria: valores.frecuencia_respiratoria,
                temperatura: valores.temperatura,
                plan_cuidados: valores.plan_cuidados,
                id_cuidado_paciente: req.body.id_cuidado_paciente,
                observaciones: valores.observaciones || 'Evaluación registrada.',
                id_enfermero,
                fecha_evaluacion: new Date()
            }, { transaction });

            advertencias = await sincronizarAlergiasPaciente(idPaciente, {
                sinAlergias,
                idsAlergias: validacionAlergias.ids,
                nombresAlergias: validacionAlergias.nombres,
                idEnfermero: id_enfermero,
                transaction,
            });

            await sincronizarAntecedentesPaciente(idPaciente, {
                sinAntecedentes: !!req.body.sin_antecedentes,
                antecedentes: extras.antecedentes,
                medicamentos: extras.medicamentos,
                familiares: extras.familiares,
            }, id_enfermero, transaction);
        });

        let url = `/internacion/historial/${id_internacion}?mensajeExito=${encodeURIComponent('Evaluación registrada correctamente.')}`;
        if (advertencias.length > 0) {
            url += `&error=${encodeURIComponent(advertencias.join(' '))}`;
        }
        res.redirect(url);

    }catch (error){
        console.error('Error al guardar la evaluación de enfermeria:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Ocurrio un error al intentar guardar los datos.' })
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
        if (!evaluacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Evaluación no encontrada' });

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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al mostrar la edición de la evaluación' });
    }
};

const actualizarEvaluacion = async (req, res) => {
    try {
        const evaluacion = await EvaluacionEnfermeria.findByPk(req.params.id);
        if (!evaluacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Evaluación no encontrada' });

        // Solo puede editarla el enfermero que la registró (o un administrador).
        if (req.usuario.rol === 'enfermero' && Number(req.usuario.id_enfermero) !== Number(evaluacion.id_enfermero)) {
            return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('Solo el enfermero que registró la evaluación o un administrador pueden editarla.')}`);
        }

        if (evaluacion.estado === 'anulada') {
            return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('No se puede editar una evaluación anulada.')}`);
        }

        const { listaCuidados, internacion } = await cargarDatosEdicionEvaluacion(evaluacion.id_internacion);

        if (internacion && !internacion.estado) {
            return res.status(400).render('enfermeria/editar-evaluacion', {
                mainClass: '',
                evaluacion,
                internacion,
                listaCuidados,
                valores: req.body,
                error: 'No se puede editar una evaluación de una internación dada de alta.',
            });
        }

        const { errores, valores } = validarEvaluacion(req.body);

        // Se aplican las mismas validaciones que al registrar la evaluación.
        const extras = validarExtrasFicha(req.body);
        errores.push(...extras.errores);
        const validacionAlergias = await validarAlergiasSeleccionadas(aArray(req.body.alergias));
        errores.push(...validacionAlergias.errores);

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
            sintomas: valores.sintomas,
            presion_arterial: valores.presion_arterial,
            frecuencia_cardiaca: valores.frecuencia_cardiaca,
            frecuencia_respiratoria: valores.frecuencia_respiratoria,
            temperatura: valores.temperatura,
            plan_cuidados: valores.plan_cuidados,
            id_cuidado_paciente: req.body.id_cuidado_paciente,
            observaciones: valores.observaciones || evaluacion.observaciones,
            fecha_actualizacion: new Date(),
            id_usuario_edicion: req.usuario.id_usuario,
        });

        res.redirect(`/internacion/historial/${evaluacion.id_internacion}?mensajeExito=${encodeURIComponent('Evaluación actualizada correctamente.')}`);
    } catch (error) {
        console.error('Error al actualizar la evaluación:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al actualizar la evaluación' });
    }
};

const anularEvaluacion = async (req, res) => {
    try {
        const evaluacion = await EvaluacionEnfermeria.findByPk(req.params.id);
        if (!evaluacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Evaluación no encontrada' });

        // Solo puede anularla el enfermero que la registró (o un administrador).
        if (req.usuario.rol === 'enfermero' && Number(req.usuario.id_enfermero) !== Number(evaluacion.id_enfermero)) {
            return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('Solo el enfermero que registró la evaluación o un administrador pueden anularla.')}`);
        }

        if (evaluacion.estado !== 'anulada') {
            // Misma guarda que para editar: con el alta médica no se toca nada.
            const internacion = await Internacion.findByPk(evaluacion.id_internacion);
            if (!internacion || !internacion.estado) {
                return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('No se puede anular una evaluación de una internación dada de alta.')}`);
            }

            // El motivo de la anulación es obligatorio.
            const motivo = limpiarTexto(req.body.motivo || req.body.motivo_anulacion);
            if (!motivo) {
                return res.redirect(`/internacion/historial/${evaluacion.id_internacion}?error=${encodeURIComponent('El motivo de anulación es obligatorio; la evaluación no se anuló.')}`);
            }

            await evaluacion.update({
                estado: 'anulada',
                motivo_anulacion: motivo,
                fecha_anulacion: new Date(),
                id_usuario_anulacion: req.usuario.id_usuario,
            });
        }

        res.redirect(`/internacion/historial/${evaluacion.id_internacion}?mensajeExito=${encodeURIComponent('Evaluación anulada.')}`);
    } catch (error) {
        console.error('Error al anular la evaluación:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al anular la evaluación' });
    }
};

// Marca una indicación médica como realizada por el enfermero logueado.
const marcarIndicacionRealizada = async (req, res) => {
  try {
    const { id } = req.params;

    // Sin perfil de enfermero no se puede firmar la realización.
    const idEnfermero =
      req.usuario && req.usuario.id_enfermero ? req.usuario.id_enfermero : null;

    if (!idEnfermero) {
      return res.redirect(`/enfermero?error=${encodeURIComponent('Tu usuario no tiene un perfil de enfermero asociado; la indicación no se marcó como realizada.')}`);
    }

    const indicacion = await IndicacionEnfermeria.findByPk(id);
    if (!indicacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Indicación no encontrada' });

    if (indicacion.estado === 'pendiente') {
      await indicacion.update({
        estado: 'realizada',
        fecha_realizacion: new Date(),
        id_enfermero: idEnfermero,
      });
    }

    res.redirect(`/enfermero?mensaje=${encodeURIComponent('Indicación marcada como realizada.')}`);
  } catch (error) {
    console.error('Error al marcar la indicación como realizada:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al actualizar la indicación' });
  }
};

// Deshace la realización de una indicación marcada por error. Conserva la
// evidencia (fecha_realizacion e id_enfermero) y registra quién la deshizo.
const deshacerIndicacionRealizada = async (req, res) => {
  try {
    const { id } = req.params;
    const indicacion = await IndicacionEnfermeria.findByPk(id);
    if (!indicacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Indicación no encontrada' });

    // Solo puede deshacerla el enfermero que la realizó o un administrador.
    const usuario = req.usuario;
    const esResponsable = !!(
      usuario &&
      usuario.id_enfermero &&
      usuario.id_enfermero === indicacion.id_enfermero
    );
    const esAdmin = !!(usuario && usuario.rol === 'admin');

    if (!esResponsable && !esAdmin) {
      return res.redirect(`/enfermero?error=${encodeURIComponent('Solo puede deshacer la realización el enfermero que la marcó o un administrador.')}`);
    }

    // Con la internación dada de alta (o cancelada) no se deshace nada. La
    // internación se deriva del parte médico de la indicación.
    const parte = await ParteMedico.findByPk(indicacion.id_parte_medico);
    const internacion = parte ? await Internacion.findByPk(parte.id_internacion) : null;
    if (!internacion || internacion.estado !== true) {
      return res.redirect(`/enfermero?error=${encodeURIComponent('No se puede deshacer la realización de una internación que ya no está activa.')}`);
    }

    if (indicacion.estado !== 'realizada') {
      return res.redirect(`/enfermero?error=${encodeURIComponent('La indicación no está marcada como realizada.')}`);
    }

    await indicacion.update({
      estado: 'pendiente',
      fecha_deshacer: new Date(),
      id_usuario_deshacer: usuario.id_usuario,
    });

    res.redirect(`/enfermero?mensaje=${encodeURIComponent('Se deshizo la realización de la indicación.')}`);
  } catch (error) {
    console.error('Error al deshacer la indicación:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al deshacer la indicación' });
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