const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const Alergia = require('../models/AlergiaModels');
const PacienteAlergia = require('../models/PacienteAlergiaModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const { obtenerAlergiasPaciente } = require('../utils/alergias');

const ROLES_QUE_ELIMINAN = ['admin', 'recepcionista'];
const TIPOS_ANTECEDENTE = ['Enfermedad', 'Cirugía', 'Otro'];

const puedeEliminar = (usuario) => !!usuario && ROLES_QUE_ELIMINAN.includes(usuario.rol);
const idEnfermero = (usuario) => (usuario && usuario.id_enfermero ? usuario.id_enfermero : null);

const limpiar = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const fechaValida = (valor) => {
  if (!valor) return null;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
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

    const [alergiasCatalogo, alergiasPaciente, antecedentes, medicamentos, familiares] =
      await Promise.all([
        Alergia.findAll({ where: { estado: true }, order: [['nombre', 'ASC']] }),
        obtenerAlergiasPaciente(paciente.id_paciente),
        Antecedente.findAll({
          where: { id_paciente: paciente.id_paciente, estado: true },
          order: [['fecha', 'DESC'], ['id_antecedente', 'DESC']],
        }),
        MedicamentoPaciente.findAll({
          where: { id_paciente: paciente.id_paciente, estado: true },
          order: [['id_medicamento_paciente', 'DESC']],
        }),
        AntecedenteFamiliar.findAll({
          where: { id_paciente: paciente.id_paciente, estado: true },
          order: [['id_antecedente_familiar', 'DESC']],
        }),
      ]);

    res.render('pacientes/ficha', {
      mainClass: '',
      paciente,
      alergiasCatalogo,
      alergiasPaciente,
      antecedentes,
      medicamentos,
      familiares,
      puedeEliminar: puedeEliminar(req.usuario),
      mensajeExito: req.query.exito || null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al mostrar la ficha clínica:', error);
    res.status(500).send('Error al mostrar la ficha clínica');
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
    res.status(500).send('Error al agregar la alergia');
  }
};

const quitarAlergia = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    await PacienteAlergia.update(
      { estado: false },
      { where: { id_paciente: req.params.id, id_alergia: req.params.idAlergia } }
    );
    return volver(res, req.params.id, 'exito', 'Alergia dada de baja.');
  } catch (error) {
    console.error('Error al quitar la alergia:', error);
    res.status(500).send('Error al quitar la alergia');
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
    res.status(500).send('Error al confirmar las alergias');
  }
};

const agregarAntecedente = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const tipo = TIPOS_ANTECEDENTE.includes(req.body.tipo) ? req.body.tipo : 'Enfermedad';
    const descripcion = limpiar(req.body.descripcion);

    if (!descripcion) {
      return volver(res, idPaciente, 'error', 'La descripción del antecedente es obligatoria.');
    }

    await Antecedente.create({
      id_paciente: idPaciente,
      tipo,
      descripcion,
      fecha: fechaValida(req.body.fecha),
      observaciones: limpiar(req.body.observaciones) || null,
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
    res.status(500).send('Error al agregar el antecedente');
  }
};

const quitarAntecedente = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    await Antecedente.update(
      { estado: false },
      { where: { id_paciente: req.params.id, id_antecedente: req.params.idAntecedente } }
    );
    return volver(res, req.params.id, 'exito', 'Antecedente dado de baja.');
  } catch (error) {
    console.error('Error al quitar el antecedente:', error);
    res.status(500).send('Error al quitar el antecedente');
  }
};

const agregarMedicamento = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const nombre = limpiar(req.body.nombre);
    if (!nombre) {
      return volver(res, idPaciente, 'error', 'El nombre del medicamento es obligatorio.');
    }

    await MedicamentoPaciente.create({
      id_paciente: idPaciente,
      nombre,
      dosis: limpiar(req.body.dosis) || null,
      frecuencia: limpiar(req.body.frecuencia) || null,
      fecha_inicio: fechaValida(req.body.fecha_inicio),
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
    res.status(500).send('Error al agregar el medicamento');
  }
};

const quitarMedicamento = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    await MedicamentoPaciente.update(
      { estado: false },
      { where: { id_paciente: req.params.id, id_medicamento_paciente: req.params.idMedicamento } }
    );
    return volver(res, req.params.id, 'exito', 'Medicamento dado de baja.');
  } catch (error) {
    console.error('Error al quitar el medicamento:', error);
    res.status(500).send('Error al quitar el medicamento');
  }
};

const agregarFamiliar = async (req, res) => {
  const idPaciente = req.params.id;

  try {
    const familiar = limpiar(req.body.familiar);
    const enfermedad = limpiar(req.body.enfermedad);

    if (!familiar || !enfermedad) {
      return volver(res, idPaciente, 'error', 'El familiar y la enfermedad son obligatorios.');
    }

    await AntecedenteFamiliar.create({
      id_paciente: idPaciente,
      familiar,
      enfermedad,
      observaciones: limpiar(req.body.observaciones) || null,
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
    res.status(500).send('Error al agregar el antecedente familiar');
  }
};

const quitarFamiliar = async (req, res) => {
  if (!puedeEliminar(req.usuario)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }

  try {
    await AntecedenteFamiliar.update(
      { estado: false },
      { where: { id_paciente: req.params.id, id_antecedente_familiar: req.params.idFamiliar } }
    );
    return volver(res, req.params.id, 'exito', 'Antecedente familiar dado de baja.');
  } catch (error) {
    console.error('Error al quitar el antecedente familiar:', error);
    res.status(500).send('Error al quitar el antecedente familiar');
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
    res.status(500).send('Error al confirmar los antecedentes');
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
