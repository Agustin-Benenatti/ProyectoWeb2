const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const Alergia = require('../models/AlergiaModels');
const PacienteAlergia = require('../models/PacienteAlergiaModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const Medicamento = require('../models/MedicamentoModels');
const Parentesco = require('../models/ParentescoModels');
const Diagnostico = require('../models/DiagnosticoModels');
const {
  obtenerAntecedentesPaciente,
  catalogoMedicamento,
  catalogoParentesco,
  catalogoDiagnostico,
} = require('../utils/antecedentes');
const { obtenerAlergiasPaciente } = require('../utils/alergias');

const ROLES_QUE_ELIMINAN = ['admin', 'recepcionista'];
const TIPOS_ANTECEDENTE = ['Enfermedad', 'Cirugía', 'Otro'];

const puedeEliminar = (usuario) => !!usuario && ROLES_QUE_ELIMINAN.includes(usuario.rol);
const idEnfermero = (usuario) => (usuario && usuario.id_enfermero ? usuario.id_enfermero : null);

const limpiar = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// Valores permitidos para la gravedad de una alergia.
const GRAVEDADES_ALERGIA = ['Leve', 'Moderada', 'Grave'];

// Longitud máxima de los campos de texto (las columnas son VARCHAR(255)).
const MAX_TEXTO = 255;

// Devuelve un mensaje de error si el texto supera la longitud máxima.
const validarTexto = (valor, etiqueta) => {
  if (valor && valor.length > MAX_TEXTO) {
    return `El campo ${etiqueta} no puede superar los ${MAX_TEXTO} caracteres.`;
  }
  return null;
};

// Valida una fecha clínica opcional: vacía se guarda como null y no se
// aceptan fechas inválidas ni posteriores a hoy.
const validarFecha = (valor, sufijo) => {
  const texto = limpiar(valor);
  if (!texto) return { fecha: null, error: null };

  // Fecha local: new Date('AAAA-MM-DD') corre un día por la zona horaria.
  const partes = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const fecha = partes ? new Date(+partes[1], +partes[2] - 1, +partes[3]) : new Date(texto);
  if (Number.isNaN(fecha.getTime())) {
    return { fecha: null, error: `La fecha ${sufijo} es inválida.` };
  }
  if (fecha > new Date()) {
    return { fecha: null, error: `La fecha ${sufijo} no puede ser posterior a hoy.` };
  }
  return { fecha, error: null };
};

const volver = (res, idPaciente, tipo, mensaje) =>
  res.redirect(`/ficha/paciente/${idPaciente}?${tipo}=${encodeURIComponent(mensaje)}`);

// Muestra la ficha clínica del paciente con sus datos, alergias y antecedentes.
const mostrarFicha = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [ObraSocial],
    });

    if (!paciente) {
      return res.status(404).render('errores/404', { mainClass: '' });
    }

    const [alergiasCatalogo, alergiasPaciente, ficha, medicamentosCatalogo, diagnosticosCatalogo, parentescosCatalogo] =
      await Promise.all([
        Alergia.findAll({ where: { estado: true }, order: [['nombre', 'ASC']] }),
        obtenerAlergiasPaciente(paciente.id_paciente),
        obtenerAntecedentesPaciente(paciente.id_paciente),
        // Catálogos 3FN: alimentan el autocompletado de los formularios.
        Medicamento.findAll({ order: [['nombre', 'ASC']] }),
        Diagnostico.findAll({ order: [['descripcion', 'ASC']] }),
        Parentesco.findAll({ order: [['nombre', 'ASC']] }),
      ]);
    const { antecedentes, medicamentos, familiares } = ficha;

    res.render('pacientes/ficha', {
      mainClass: '',
      paciente,
      alergiasCatalogo,
      alergiasPaciente,
      antecedentes,
      medicamentos,
      familiares,
      medicamentosCatalogo,
      diagnosticosCatalogo,
      parentescosCatalogo,
      puedeEliminar: puedeEliminar(req.usuario),
      mensajeExito: req.query.exito || null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al mostrar la ficha clínica:', error);
    return res.status(500).render('errores/500', { mainClass: '' });
  }
};

// Agrega una alergia. El enfermero solo suma; recepción/admin pueden reactivar una dada de baja.
const agregarAlergia = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const alergia = await Alergia.findByPk(req.body.id_alergia);
    if (!alergia) {
      return volver(res, idPaciente, 'error', 'Seleccioná una alergia válida.');
    }

    const observaciones = limpiar(req.body.observaciones) || null;
    const gravedad = limpiar(req.body.gravedad) || null;

    if (gravedad && !GRAVEDADES_ALERGIA.includes(gravedad)) {
      return volver(res, idPaciente, 'error', 'La gravedad debe ser Leve, Moderada o Grave.');
    }

    const errorTexto =
      validarTexto(observaciones, 'observaciones') || validarTexto(gravedad, 'gravedad');
    if (errorTexto) {
      return volver(res, idPaciente, 'error', errorTexto);
    }

    const [registro, creado] = await PacienteAlergia.findOrCreate({
      where: { id_paciente: idPaciente, id_alergia: alergia.id_alergia },
      defaults: {
        estado: true,
        fecha_registro: new Date(),
        id_enfermero: idEnfermero(req.usuario),
        observaciones,
        gravedad,
      },
    });

    if (!creado) {
      if (!registro.estado) {
        if (!puedeEliminar(req.usuario)) {
          return volver(res, idPaciente, 'error', 'Esa alergia estaba dada de baja. Pedile a recepción que la reactive.');
        }
        await registro.update({
          estado: true,
          fecha_registro: new Date(),
          id_enfermero: idEnfermero(req.usuario),
        });
      } else {
        return volver(res, idPaciente, 'exito', 'La alergia ya estaba registrada.');
      }
    }

    await Paciente.update(
      { alergias_verificadas: true, fecha_verificacion_alergias: new Date() },
      { where: { id_paciente: idPaciente } }
    );

    return volver(res, idPaciente, 'exito', 'Alergia agregada correctamente.');
  } catch (error) {
    console.error('Error al agregar la alergia:', error);
    return volver(res, idPaciente, 'error', 'No se pudo agregar la alergia. Intentá nuevamente.');
  }
};

const quitarAlergia = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    const registro = await PacienteAlergia.findOne({
      where: { id_paciente: req.params.id, id_alergia: req.params.idAlergia },
    });

    if (!registro) {
      return volver(res, req.params.id, 'error', 'No se encontró esa alergia en la ficha del paciente.');
    }
    if (!registro.estado) {
      return volver(res, req.params.id, 'error', 'Esa alergia ya estaba dada de baja.');
    }

    await registro.update({ estado: false });
    return volver(res, req.params.id, 'exito', 'Alergia dada de baja.');
  } catch (error) {
    console.error('Error al quitar la alergia:', error);
    return volver(res, req.params.id, 'error', 'No se pudo dar de baja la alergia. Intentá nuevamente.');
  }
};

const marcarSinAlergias = async (req, res) => {
  try {
    const activas = await PacienteAlergia.count({
      where: { id_paciente: req.params.id, estado: true },
    });

    if (activas > 0) {
      return volver(res, req.params.id, 'error', 'El paciente tiene alergias activas. Quitalas primero.');
    }

    await Paciente.update(
      { alergias_verificadas: true, fecha_verificacion_alergias: new Date() },
      { where: { id_paciente: req.params.id } }
    );

    return volver(res, req.params.id, 'exito', 'Se registró que el paciente no tiene alergias.');
  } catch (error) {
    console.error('Error al confirmar que no tiene alergias:', error);
    return volver(res, req.params.id, 'error', 'No se pudieron confirmar las alergias. Intentá nuevamente.');
  }
};

const agregarAntecedente = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const tipo = TIPOS_ANTECEDENTE.includes(req.body.tipo) ? req.body.tipo : 'Enfermedad';
    const descripcion = limpiar(req.body.descripcion);
    const observaciones = limpiar(req.body.observaciones) || null;

    if (!descripcion) {
      return volver(res, idPaciente, 'error', 'La descripción del antecedente es obligatoria.');
    }

    const errorTexto =
      validarTexto(descripcion, 'descripción') || validarTexto(observaciones, 'observaciones');
    if (errorTexto) {
      return volver(res, idPaciente, 'error', errorTexto);
    }

    const { fecha, error } = validarFecha(req.body.fecha, 'del antecedente');
    if (error) {
      return volver(res, idPaciente, 'error', error);
    }

    // 3FN: la descripción se guarda una sola vez en el catálogo `diagnostico`.
    const diagnostico = await catalogoDiagnostico(descripcion);
    await Antecedente.create({
      id_paciente: idPaciente,
      tipo,
      id_diagnostico: diagnostico.id_diagnostico,
      fecha,
      observaciones,
      id_enfermero: idEnfermero(req.usuario),
      estado: true,
      fecha_registro: new Date(),
    });

    await Paciente.update(
      { antecedentes_verificados: true, fecha_verificacion_antecedentes: new Date() },
      { where: { id_paciente: idPaciente } }
    );

    return volver(res, idPaciente, 'exito', 'Antecedente agregado correctamente.');
  } catch (error) {
    console.error('Error al agregar el antecedente:', error);
    return volver(res, idPaciente, 'error', 'No se pudo agregar el antecedente. Intentá nuevamente.');
  }
};

const quitarAntecedente = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    const registro = await Antecedente.findOne({
      where: { id_paciente: req.params.id, id_antecedente: req.params.idAntecedente },
    });

    if (!registro) {
      return volver(res, req.params.id, 'error', 'No se encontró ese antecedente en la ficha del paciente.');
    }
    if (!registro.estado) {
      return volver(res, req.params.id, 'error', 'Ese antecedente ya estaba dado de baja.');
    }

    await registro.update({ estado: false });
    return volver(res, req.params.id, 'exito', 'Antecedente dado de baja.');
  } catch (error) {
    console.error('Error al quitar el antecedente:', error);
    return volver(res, req.params.id, 'error', 'No se pudo dar de baja el antecedente. Intentá nuevamente.');
  }
};

const agregarMedicamento = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const nombre = limpiar(req.body.nombre);
    const dosis = limpiar(req.body.dosis) || null;
    const frecuencia = limpiar(req.body.frecuencia) || null;

    if (!nombre) {
      return volver(res, idPaciente, 'error', 'El nombre del medicamento es obligatorio.');
    }

    const errorTexto =
      validarTexto(nombre, 'nombre') ||
      validarTexto(dosis, 'dosis') ||
      validarTexto(frecuencia, 'frecuencia');
    if (errorTexto) {
      return volver(res, idPaciente, 'error', errorTexto);
    }

    const { fecha, error } = validarFecha(req.body.fecha_inicio, 'de inicio del medicamento');
    if (error) {
      return volver(res, idPaciente, 'error', error);
    }

    // 3FN: el nombre se guarda una sola vez en el catálogo `medicamento`.
    const medicamento = await catalogoMedicamento(nombre);
    await MedicamentoPaciente.create({
      id_paciente: idPaciente,
      id_medicamento: medicamento.id_medicamento,
      dosis,
      frecuencia,
      fecha_inicio: fecha,
      id_enfermero: idEnfermero(req.usuario),
      estado: true,
      fecha_registro: new Date(),
    });

    await Paciente.update(
      { antecedentes_verificados: true, fecha_verificacion_antecedentes: new Date() },
      { where: { id_paciente: idPaciente } }
    );

    return volver(res, idPaciente, 'exito', 'Medicamento agregado correctamente.');
  } catch (error) {
    console.error('Error al agregar el medicamento:', error);
    return volver(res, idPaciente, 'error', 'No se pudo agregar el medicamento. Intentá nuevamente.');
  }
};

const quitarMedicamento = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    const registro = await MedicamentoPaciente.findOne({
      where: {
        id_paciente: req.params.id,
        id_medicamento_paciente: req.params.idMedicamento,
      },
    });

    if (!registro) {
      return volver(res, req.params.id, 'error', 'No se encontró ese medicamento en la ficha del paciente.');
    }
    if (!registro.estado) {
      return volver(res, req.params.id, 'error', 'Ese medicamento ya estaba dado de baja.');
    }

    await registro.update({ estado: false });
    return volver(res, req.params.id, 'exito', 'Medicamento dado de baja.');
  } catch (error) {
    console.error('Error al quitar el medicamento:', error);
    return volver(res, req.params.id, 'error', 'No se pudo dar de baja el medicamento. Intentá nuevamente.');
  }
};

const agregarFamiliar = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const familiar = limpiar(req.body.familiar);
    const enfermedad = limpiar(req.body.enfermedad);
    const observaciones = limpiar(req.body.observaciones) || null;

    if (!familiar || !enfermedad) {
      return volver(res, idPaciente, 'error', 'El familiar y la enfermedad son obligatorios.');
    }

    const errorTexto =
      validarTexto(familiar, 'familiar') ||
      validarTexto(enfermedad, 'enfermedad') ||
      validarTexto(observaciones, 'observaciones');
    if (errorTexto) {
      return volver(res, idPaciente, 'error', errorTexto);
    }

    // 3FN: el parentesco va al catálogo `parentesco` y la enfermedad al
    // catálogo `diagnostico`.
    const parentesco = await catalogoParentesco(familiar);
    const diagnostico = await catalogoDiagnostico(enfermedad);
    await AntecedenteFamiliar.create({
      id_paciente: idPaciente,
      id_parentesco: parentesco.id_parentesco,
      id_diagnostico: diagnostico.id_diagnostico,
      observaciones,
      id_enfermero: idEnfermero(req.usuario),
      estado: true,
      fecha_registro: new Date(),
    });

    await Paciente.update(
      { antecedentes_verificados: true, fecha_verificacion_antecedentes: new Date() },
      { where: { id_paciente: idPaciente } }
    );

    return volver(res, idPaciente, 'exito', 'Antecedente familiar agregado correctamente.');
  } catch (error) {
    console.error('Error al agregar el antecedente familiar:', error);
    return volver(res, idPaciente, 'error', 'No se pudo agregar el antecedente familiar. Intentá nuevamente.');
  }
};

const quitarFamiliar = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    const registro = await AntecedenteFamiliar.findOne({
      where: {
        id_paciente: req.params.id,
        id_antecedente_familiar: req.params.idFamiliar,
      },
    });

    if (!registro) {
      return volver(res, req.params.id, 'error', 'No se encontró ese antecedente familiar en la ficha del paciente.');
    }
    if (!registro.estado) {
      return volver(res, req.params.id, 'error', 'Ese antecedente familiar ya estaba dado de baja.');
    }

    await registro.update({ estado: false });
    return volver(res, req.params.id, 'exito', 'Antecedente familiar dado de baja.');
  } catch (error) {
    console.error('Error al quitar el antecedente familiar:', error);
    return volver(res, req.params.id, 'error', 'No se pudo dar de baja el antecedente familiar. Intentá nuevamente.');
  }
};

const marcarSinAntecedentes = async (req, res) => {
  try {
    const idPaciente = req.params.id;
    const [totalAntecedentes, totalMedicamentos, totalFamiliares] = await Promise.all([
      Antecedente.count({ where: { id_paciente: idPaciente, estado: true } }),
      MedicamentoPaciente.count({ where: { id_paciente: idPaciente, estado: true } }),
      AntecedenteFamiliar.count({ where: { id_paciente: idPaciente, estado: true } }),
    ]);

    if (totalAntecedentes + totalMedicamentos + totalFamiliares > 0) {
      return volver(res, idPaciente, 'error', 'El paciente tiene antecedentes activos. Quitalos primero.');
    }

    await Paciente.update(
      { antecedentes_verificados: true, fecha_verificacion_antecedentes: new Date() },
      { where: { id_paciente: idPaciente } }
    );

    return volver(res, idPaciente, 'exito', 'Se registró que el paciente no tiene antecedentes.');
  } catch (error) {
    console.error('Error al confirmar que no tiene antecedentes:', error);
    return volver(res, idPaciente, 'error', 'No se pudieron confirmar los antecedentes. Intentá nuevamente.');
  }
};

module.exports = {
  mostrarFicha,
  agregarAlergia,
  quitarAlergia,
  marcarSinAlergias,
  agregarAntecedente,
  quitarAntecedente,
  agregarMedicamento,
  quitarMedicamento,
  agregarFamiliar,
  quitarFamiliar,
  marcarSinAntecedentes,
};
