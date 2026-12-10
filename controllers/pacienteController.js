const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const Admision = require('../models/AdmisionModels');
const HistorialMedico = require('../models/HistorialMedicoModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const PacienteAlergia = require('../models/PacienteAlergiaModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const sequelize = require('../config/db');
const { where: sqlWhere, fn, col } = require('sequelize');

// Campos que se pueden cargar/editar desde el formulario de paciente.
const CAMPOS_PACIENTE = [
  'nombre',
  'apellido',
  'sexo',
  'peso',
  'altura',
  'fecha_nacimiento',
  'direccion',
  'telefono',
  'id_obra_social',
];

const construirDatosPaciente = (body) => {
  const datos = {};
  for (const campo of CAMPOS_PACIENTE) {
    if (body[campo] !== undefined) datos[campo] = body[campo];
  }
  return datos;
};

// Mostrar todos los pacientes (los NN solo aparecen en pendientes de identificación)
const mostrarPacientes = async (req, res) => {
  try {
    const pacientes = await Paciente.findAll({
      where: { pacientenn: false },
      include: { model: ObraSocial, attributes: ['nombre'] }
    });
    res.render('pacientes/lista', { mainClass: '', pacientes });
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    res.status(500).send('Error al obtener pacientes');
  }
};

// Mostrar formulario para crear paciente
const mostrarFormularioCrear = async (req, res) => {
  try {
    const obrasSociales = await ObraSocial.findAll();
    const dni = req.query.dni || '';
    res.render('pacientes/crear', { mainClass: '', obrasSociales, dni});
  } catch (error) {
    console.error('Error al cargar obras sociales:', error);
    res.status(500).send('Error al cargar formulario');
  }
};

// Crear paciente
const crearPaciente = async (req, res) => {
  const data = construirDatosPaciente(req.body);

  // Todo paciente nuevo se crea activo y como paciente identificado.
  data.estado = true;
  data.pacientenn = false;

  if (!data.id_obra_social || data.id_obra_social === '') {
    data.id_obra_social = null;
  }

  // Manejar peso (opcional)
  if (data.peso && data.peso.trim() !== '') {
    data.peso = parseFloat(data.peso.replace(',', '.'));
    if (isNaN(data.peso)) return res.status(400).send('Peso inválido');
  } else {
    data.peso = null;
  }

  // Manejar altura (opcional)
  if (data.altura && data.altura.trim() !== '') {
    data.altura = parseFloat(data.altura.replace(',', '.'));
    if (isNaN(data.altura)) return res.status(400).send('Altura inválida');
  } else {
    data.altura = null;
  }

  const dniNormalizado = String(data.dni || '').replace(/\./g, '').trim();

  // Busca un paciente con el mismo DNI ignorando los puntos.
  const buscarPorDni = () => Paciente.findOne({
    where: sqlWhere(fn('REPLACE', col('dni'), '.', ''), dniNormalizado),
  });

  // Vuelve a mostrar el formulario con el aviso de DNI duplicado.
  const mostrarDuplicado = async (pacienteExistente) => {
    const obrasSociales = await ObraSocial.findAll();
    const nombre = [pacienteExistente.nombre, pacienteExistente.apellido]
      .filter(Boolean)
      .join(' ');
    const estado = pacienteExistente.estado ? '' : ' (inactivo)';

    return res.status(409).render('pacientes/crear', {
      mainClass: '',
      obrasSociales,
      dni: data.dni,
      valores: data,
      mensaje: `El paciente ya está registrado con ese DNI: ${nombre}${estado}.`,
    });
  };

  try {
    const existente = await buscarPorDni();
    if (existente) {
      return mostrarDuplicado(existente);
    }

    await Paciente.create(data);
    res.redirect('/pacientes');
  } catch (error) {
    // Respaldo por si el DNI se duplica entre la verificación y el insert.
    if (error.name === 'SequelizeUniqueConstraintError') {
      const existente = await buscarPorDni();
      if (existente) {
        return mostrarDuplicado(existente);
      }
    }

    console.error('Error al crear paciente:', error);
    res.status(400).send(error.message);
  }
};

// Mostrar formulario de edición
const mostrarFormularioEditar = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    const obrasSociales = await ObraSocial.findAll();

    if (!paciente) return res.status(404).send('Paciente no encontrado');

    res.render('pacientes/editar', { mainClass: '', obrasSociales, paciente });
  } catch (error) {
    console.error('Error al cargar paciente:', error);
    res.status(500).send('Error al cargar paciente');
  }
};

// Editar paciente
const editarPaciente = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).send('Paciente no encontrado');

    const data = construirDatosPaciente(req.body);

    // El DNI no se modifica desde la edición.

    if (!data.id_obra_social || data.id_obra_social === '') {
      data.id_obra_social = null;
    }

    // Manejar peso (opcional)
    if (data.peso && data.peso.trim() !== '') {
      data.peso = parseFloat(data.peso.replace(',', '.'));
      if (isNaN(data.peso)) throw new Error('Peso inválido');
    } else {
      data.peso = null;
    }

    // Manejar altura (opcional)
    if (data.altura && data.altura.trim() !== '') {
      data.altura = parseFloat(data.altura.replace(',', '.'));
      if (isNaN(data.altura)) throw new Error('Altura inválida');
    } else {
      data.altura = null;
    }

    await paciente.update(data);
    res.redirect('/pacientes');
  } catch (error) {
    console.error('Error al editar paciente:', error);
    res.status(400).send(error.message);
  }
};

// Baja logica
const bajaLogica = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).send('Paciente no encontrado');

    paciente.estado = !paciente.estado;
    await paciente.save();

    res.redirect('/pacientes');
  } catch (error) {
    console.error('Error al cambiar estado del paciente:', error);
    res.status(500).send('Error al cambiar estado');
  }
};

// Contactos de emergencia del paciente
const mostrarContactos = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [ContactoEmergencia],
    });

    if (!paciente) return res.status(404).send('Paciente no encontrado');

    res.render('pacientes/contactos', {
      mainClass: '',
      paciente,
      error: null,
      valores: {},
    });
  } catch (error) {
    console.error('Error al cargar los contactos de emergencia:', error);
    res.status(500).send('Error al cargar los contactos de emergencia');
  }
};

const crearContacto = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [ContactoEmergencia],
    });

    if (!paciente) return res.status(404).send('Paciente no encontrado');

    const { nombre_contacto, telefono, relacion } = req.body;

    if (!nombre_contacto || !nombre_contacto.trim() ||
        !telefono || !telefono.trim() ||
        !relacion || !relacion.trim()) {
      return res.status(400).render('pacientes/contactos', {
        mainClass: '',
        paciente,
        error: 'El nombre, el teléfono y la relación son obligatorios.',
        valores: req.body,
      });
    }

    await ContactoEmergencia.create({
      id_paciente: paciente.id_paciente,
      nombre_contacto: nombre_contacto.trim(),
      telefono: telefono.trim(),
      relacion: relacion.trim(),
    });

    res.redirect(`/pacientes/${paciente.id_paciente}/contactos`);
  } catch (error) {
    console.error('Error al crear el contacto de emergencia:', error);
    res.status(500).send('Error al crear el contacto de emergencia');
  }
};

const eliminarContacto = async (req, res) => {
  try {
    const { id, idContacto } = req.params;

    const contacto = await ContactoEmergencia.findByPk(idContacto);

    if (contacto && Number(contacto.id_paciente) === Number(id)) {
      await contacto.destroy();
    }

    res.redirect(`/pacientes/${id}/contactos`);
  } catch (error) {
    console.error('Error al eliminar el contacto de emergencia:', error);
    res.status(500).send('Error al eliminar el contacto de emergencia');
  }
};

// Normaliza el DNI quitando puntos y espacios.
const normalizarDni = (dni) => String(dni || '').replace(/\./g, '').trim();

const datosIdentificacion = async (paciente) => {
  const obrasSociales = await ObraSocial.findAll();
  const admisionesCount = await Admision.count({
    where: { id_paciente: paciente.id_paciente },
  });
  return { obrasSociales, admisionesCount };
};

// Mueve todos los registros del paciente NN al paciente real y elimina el NN.
const fusionarPacienteNN = async (idNn, idReal) => {
  await sequelize.transaction(async (transaction) => {
    await Admision.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );
    await HistorialMedico.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );
    await ContactoEmergencia.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );

    // Alergias: se mueven al paciente real salvo que ya las tenga.
    const alergiasNN = await PacienteAlergia.findAll({
      where: { id_paciente: idNn },
      transaction,
    });

    for (const alergiaNN of alergiasNN) {
      const existente = await PacienteAlergia.findOne({
        where: { id_paciente: idReal, id_alergia: alergiaNN.id_alergia },
        transaction,
      });

      if (existente) {
        // Se conserva el registro del paciente real y se completa lo que falte.
        await existente.update(
          {
            estado: existente.estado || alergiaNN.estado,
            gravedad: existente.gravedad || alergiaNN.gravedad,
            observaciones: existente.observaciones || alergiaNN.observaciones,
            id_enfermero: existente.id_enfermero || alergiaNN.id_enfermero,
          },
          { transaction }
        );
        await alergiaNN.destroy({ transaction });
      } else {
        await alergiaNN.update({ id_paciente: idReal }, { transaction });
      }
    }

    // Antecedentes, medicación y antecedentes familiares.
    await Antecedente.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );
    await MedicamentoPaciente.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );
    await AntecedenteFamiliar.update(
      { id_paciente: idReal },
      { where: { id_paciente: idNn }, transaction }
    );

    // Si el NN tenía los datos verificados, el paciente real también queda verificado.
    const nn = await Paciente.findByPk(idNn, { transaction });
    const real = await Paciente.findByPk(idReal, { transaction });

    if (nn && real) {
      await real.update(
        {
          alergias_verificadas: real.alergias_verificadas || nn.alergias_verificadas,
          fecha_verificacion_alergias:
            real.fecha_verificacion_alergias || nn.fecha_verificacion_alergias,
          antecedentes_verificados:
            real.antecedentes_verificados || nn.antecedentes_verificados,
          fecha_verificacion_antecedentes:
            real.fecha_verificacion_antecedentes || nn.fecha_verificacion_antecedentes,
        },
        { transaction }
      );
    }

    await Paciente.destroy({
      where: { id_paciente: idNn },
      transaction,
    });
  });
};

const validarDatosIdentificacion = (body) => {
  const nombre = (body.nombre || '').trim();
  const apellido = (body.apellido || '').trim();
  const sexo = (body.sexo || '').trim();
  const fecha = body.fecha_nacimiento ? new Date(body.fecha_nacimiento) : null;
  const direccion = (body.direccion || '').trim();
  const telefono = (body.telefono || '').trim();

  if (nombre.length < 3 || !/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/.test(nombre)) {
    return 'El nombre debe tener al menos 3 caracteres y solo letras.';
  }
  if (apellido.length < 3 || !/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/.test(apellido)) {
    return 'El apellido debe tener al menos 3 caracteres y solo letras.';
  }
  if (!['Femenino', 'Masculino', 'Otro', 'Sin especificar'].includes(sexo)) {
    return 'Seleccioná el sexo del paciente.';
  }
  if (!fecha || Number.isNaN(fecha.getTime())) {
    return 'La fecha de nacimiento es inválida.';
  }
  if (fecha > new Date()) {
    return 'La fecha de nacimiento no puede ser posterior a hoy.';
  }
  if (!direccion) return 'La dirección es obligatoria.';
  if (!telefono) return 'El teléfono es obligatorio.';

  return null;
};

// Muestra el formulario para identificar a un paciente NN.
const mostrarFormularioIdentificacion = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).send('Paciente no encontrado');

    if (!paciente.pacientenn) {
      return res.redirect(`/historial/paciente/${paciente.id_paciente}`);
    }

    const { obrasSociales, admisionesCount } = await datosIdentificacion(paciente);

    res.render('pacientes/identificar', {
      mainClass: '',
      paciente,
      obrasSociales,
      admisionesCount,
      mostrarDatos: false,
      valores: { dni: '' },
      error: null,
    });
  } catch (error) {
    console.error('Error al mostrar la identificación del paciente:', error);
    res.status(500).send('Error al cargar la identificación');
  }
};

// Identifica al paciente NN por DNI y fusiona (o completa) sus datos.
const identificarPaciente = async (req, res) => {
  try {
    const nn = await Paciente.findByPk(req.params.id);
    if (!nn) return res.status(404).send('Paciente no encontrado');

    if (!nn.pacientenn) {
      return res.redirect(`/historial/paciente/${nn.id_paciente}`);
    }

    const { obrasSociales, admisionesCount } = await datosIdentificacion(nn);
    const dni = normalizarDni(req.body.dni);
    const valores = { ...req.body, dni };

    const render = (opciones = {}) => {
      res.status(opciones.status || 200).render('pacientes/identificar', {
        mainClass: '',
        paciente: nn,
        obrasSociales,
        admisionesCount,
        mostrarDatos: !!opciones.mostrarDatos,
        valores: opciones.valores || valores,
        error: opciones.error || null,
      });
    };

    if (!/^\d{7,10}$/.test(dni)) {
      return render({
        error: 'El DNI debe tener entre 7 y 10 dígitos.',
        status: 400,
      });
    }

    // Buscamos comparando sin puntos, por si el paciente fue cargado con formato.
    const pacienteExistente = await Paciente.findOne({
      where: sqlWhere(fn('REPLACE', col('dni'), '.', ''), dni),
    });

    // Si el DNI ya existe, fusionamos los registros del NN con ese paciente.
    if (pacienteExistente) {
      if (pacienteExistente.id_paciente === nn.id_paciente) {
        return render({ error: 'Ese DNI ya pertenece a este paciente.', status: 400 });
      }
      if (pacienteExistente.pacientenn) {
        return render({
          error: 'Ese DNI pertenece a otro paciente NN. Verificá los datos.',
          status: 400,
        });
      }

      await fusionarPacienteNN(nn.id_paciente, pacienteExistente.id_paciente);
      return res.redirect(`/historial/paciente/${pacienteExistente.id_paciente}?fusion=1`);
    }

    // Si el DNI no existe, pedimos los datos para convertir al NN en paciente real.
    if (req.body.paso !== 'datos') {
      return render({ mostrarDatos: true, valores: { dni } });
    }

    const errorDatos = validarDatosIdentificacion(req.body);
    if (errorDatos) {
      return render({ mostrarDatos: true, error: errorDatos, status: 400 });
    }

    try {
      await nn.update({
        dni,
        nombre: req.body.nombre.trim(),
        apellido: req.body.apellido.trim(),
        sexo: req.body.sexo.trim(),
        fecha_nacimiento: req.body.fecha_nacimiento,
        direccion: req.body.direccion.trim(),
        telefono: req.body.telefono.trim(),
        id_obra_social: req.body.id_obra_social ? Number(req.body.id_obra_social) : null,
        pacientenn: false,
        estado: true,
      });
    } catch (e) {
      if (e.name === 'SequelizeUniqueConstraintError') {
        return render({
          mostrarDatos: true,
          error: 'Ya existe un paciente con ese DNI.',
          status: 400,
        });
      }
      throw e;
    }

    return res.redirect(`/historial/paciente/${nn.id_paciente}?identificado=1`);
  } catch (error) {
    console.error('Error al identificar al paciente:', error);
    res.status(500).send('Error al identificar al paciente');
  }
};

module.exports = {
  mostrarPacientes,
  mostrarFormularioCrear,
  crearPaciente,
  mostrarFormularioEditar,
  editarPaciente,
  bajaLogica,
  mostrarFormularioIdentificacion,
  identificarPaciente,
  mostrarContactos,
  crearContacto,
  eliminarContacto,
};
