const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const Admision = require('../models/AdmisionModels');
const Internacion = require('../models/InternacionModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const Parentesco = require('../models/ParentescoModels');
const PacienteAlergia = require('../models/PacienteAlergiaModels');
const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const sequelize = require('../config/db');
const { catalogoParentesco } = require('../utils/antecedentes');
const { where: sqlWhere, fn, col } = require('sequelize');

// Campos que se pueden cargar/editar desde el formulario de paciente.
const CAMPOS_PACIENTE = [
  'dni',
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

// Normaliza el DNI quitando puntos y espacios.
const normalizarDni = (dni) => String(dni || '').replace(/\./g, '').trim();

const construirDatosPaciente = (body) => {
  const datos = {};
  for (const campo of CAMPOS_PACIENTE) {
    if (body[campo] !== undefined) datos[campo] = body[campo];
  }
  // El DNI siempre se guarda normalizado: solo dígitos, sin puntos.
  if (datos.dni !== undefined) datos.dni = normalizarDni(datos.dni);
  return datos;
};

// Mostrar todos los pacientes (los NN solo aparecen en pendientes de identificación)
const mostrarPacientes = async (req, res) => {
  try {
    const pacientes = await Paciente.findAll({
      where: { pacientenn: false },
      include: { model: ObraSocial, attributes: ['nombre'] }
    });
    res.render('pacientes/lista', {
      mainClass: '',
      pacientes,
      mensajeExito: req.query.exito ? 'Operación realizada correctamente.' : null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al obtener pacientes:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al obtener pacientes' });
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
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar formulario' });
  }
};

// Vuelve a mostrar el formulario de creación con un mensaje de error amable.
const mostrarErrorCrear = async (res, data, mensaje) => {
  try {
    const obrasSociales = await ObraSocial.findAll();
    return res.status(400).render('pacientes/crear', {
      mainClass: '',
      obrasSociales,
      dni: data.dni || '',
      valores: data,
      errores: [mensaje],
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de creación:', error);
    return res.redirect(`/pacientes?error=${encodeURIComponent(mensaje)}`);
  }
};

// Crear paciente
const crearPaciente = async (req, res) => {
  const data = construirDatosPaciente(req.body);

  // Todo paciente nuevo se crea activo y como paciente identificado.
  data.estado = true;
  data.pacientenn = false;

  // El teléfono es opcional: si no vino, se guarda vacío (la columna es NOT NULL).
  if (data.telefono === undefined) {
    data.telefono = '';
  }

  if (!data.id_obra_social || data.id_obra_social === '') {
    data.id_obra_social = null;
  }

  // Manejar peso (opcional)
  if (data.peso && String(data.peso).trim() !== '') {
    const peso = parseFloat(String(data.peso).replace(',', '.'));
    if (Number.isNaN(peso)) return mostrarErrorCrear(res, data, 'El peso debe ser un número válido.');
    data.peso = peso;
  } else {
    data.peso = null;
  }

  // Manejar altura (opcional)
  if (data.altura && String(data.altura).trim() !== '') {
    const altura = parseFloat(String(data.altura).replace(',', '.'));
    if (Number.isNaN(altura)) return mostrarErrorCrear(res, data, 'La altura debe ser un número válido.');
    data.altura = altura;
  } else {
    data.altura = null;
  }

  const dniNormalizado = normalizarDni(data.dni);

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
      dni: dniNormalizado,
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
    return mostrarErrorCrear(res, data, 'No se pudo crear el paciente. Verificá los datos e intentá nuevamente.');
  }
};

// Mostrar formulario de edición
const mostrarFormularioEditar = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    const obrasSociales = await ObraSocial.findAll();

    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    res.render('pacientes/editar', { mainClass: '', obrasSociales, paciente });
  } catch (error) {
    console.error('Error al cargar paciente:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar paciente' });
  }
};

// Vuelve a mostrar el formulario de edición con un mensaje de error amable.
const mostrarErrorEditar = async (res, paciente, data, mensaje) => {
  try {
    const obrasSociales = await ObraSocial.findAll();
    return res.status(400).render('pacientes/editar', {
      mainClass: '',
      obrasSociales,
      paciente: { ...paciente.get({ plain: true }), ...data },
      errores: [mensaje],
    });
  } catch (error) {
    console.error('Error al mostrar el formulario de edición:', error);
    return res.redirect(`/pacientes?error=${encodeURIComponent(mensaje)}`);
  }
};

// Editar paciente
const editarPaciente = async (req, res) => {
  let paciente = null;

  try {
    paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    const data = construirDatosPaciente(req.body);

    // El DNI no se modifica desde la edición: solo se normaliza a dígitos.
    if (data.dni !== undefined && data.dni !== normalizarDni(paciente.dni)) {
      return mostrarErrorEditar(res, paciente, data, 'El DNI no se puede modificar.');
    }
    data.dni = normalizarDni(paciente.dni);

    if (!data.id_obra_social || data.id_obra_social === '') {
      data.id_obra_social = null;
    }

    // Manejar peso (opcional)
    if (data.peso && String(data.peso).trim() !== '') {
      const peso = parseFloat(String(data.peso).replace(',', '.'));
      if (Number.isNaN(peso)) {
        return mostrarErrorEditar(res, paciente, data, 'El peso debe ser un número válido.');
      }
      data.peso = peso;
    } else {
      data.peso = null;
    }

    // Manejar altura (opcional)
    if (data.altura && String(data.altura).trim() !== '') {
      const altura = parseFloat(String(data.altura).replace(',', '.'));
      if (Number.isNaN(altura)) {
        return mostrarErrorEditar(res, paciente, data, 'La altura debe ser un número válido.');
      }
      data.altura = altura;
    } else {
      data.altura = null;
    }

    await paciente.update(data);
    res.redirect('/pacientes');
  } catch (error) {
    console.error('Error al editar paciente:', error);
    const mensaje = 'No se pudieron guardar los cambios del paciente. Verificá los datos e intentá nuevamente.';
    if (paciente) {
      return mostrarErrorEditar(res, paciente, construirDatosPaciente(req.body), mensaje);
    }
    return res.redirect(`/pacientes?error=${encodeURIComponent(mensaje)}`);
  }
};

// Devuelve la admisión activa que el paciente tiene "en uso": sin internación
// (admitido o programada) o con internación activa. Las admisiones cuya
// internación ya fue dada de alta no cuentan como ocupadas.
const admisionEnUsoDe = async (idPaciente) => {
  const admisiones = await Admision.findAll({
    where: { id_paciente: idPaciente, estado: true },
    include: [{ model: Internacion, required: false }],
  });

  return admisiones.find((adm) => !adm.Internacion || adm.Internacion.estado) || null;
};

// Devuelve la internación activa del paciente, si tiene.
const internacionActivaDe = async (idPaciente) => Internacion.findOne({
  where: { estado: true },
  include: [{ model: Admision, where: { id_paciente: idPaciente }, required: true }],
});

// Baja logica
const bajaLogica = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    // Solo se bloquea la baja (pasar a inactivo), no la reactivación.
    if (paciente.estado) {
      if (paciente.pacientenn) {
        return res.redirect(`/pacientes?error=${encodeURIComponent('No se puede dar de baja a un paciente sin identificar (NN). Identificalo primero.')}`);
      }

      const internacionActiva = await internacionActivaDe(paciente.id_paciente);
      if (internacionActiva) {
        return res.redirect(`/pacientes?error=${encodeURIComponent('No se puede dar de baja al paciente porque tiene una internación activa.')}`);
      }

      const admision = await admisionEnUsoDe(paciente.id_paciente);
      if (admision) {
        return res.redirect(`/pacientes?error=${encodeURIComponent('No se puede dar de baja al paciente porque tiene una admisión activa. Cancelala o dale de alta antes de continuar.')}`);
      }
    }

    paciente.estado = !paciente.estado;
    await paciente.save();

    // Desde la admisión se puede reactivar a un paciente: al confirmar se
    // vuelve a la búsqueda con su DNI y el formulario listo para continuar.
    if (req.body.origen === 'admision') {
      const dni = String(req.body.dni || paciente.dni || '').replace(/\./g, '');
      return res.redirect(`/admision/nueva?dni=${encodeURIComponent(dni)}${paciente.estado ? '&reactivado=1' : ''}`);
    }

    res.redirect('/pacientes');
  } catch (error) {
    console.error('Error al cambiar estado del paciente:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cambiar estado' });
  }
};

// Contactos de emergencia del paciente
const mostrarContactos = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [{ model: ContactoEmergencia, include: [{ model: Parentesco, as: 'Parentesco' }] }],
    });

    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    res.render('pacientes/contactos', {
      mainClass: '',
      paciente,
      parentescosCatalogo: await Parentesco.findAll({ order: [['nombre', 'ASC']] }),
      error: null,
      valores: {},
    });
  } catch (error) {
    console.error('Error al cargar los contactos de emergencia:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar los contactos de emergencia' });
  }
};

// Vuelve a mostrar los contactos del paciente con un mensaje de error amable.
const mostrarContactosError = async (res, idPaciente, mensaje) => {
  try {
    const paciente = await Paciente.findByPk(idPaciente, {
      include: [{ model: ContactoEmergencia, include: [{ model: Parentesco, as: 'Parentesco' }] }],
    });

    if (!paciente) return res.redirect('/pacientes');

    return res.status(400).render('pacientes/contactos', {
      mainClass: '',
      paciente,
      error: mensaje,
      valores: {},
    });
  } catch (error) {
    console.error('Error al mostrar los contactos de emergencia:', error);
    return res.redirect('/pacientes');
  }
};

const crearContacto = async (req, res) => {
  let paciente = null;

  try {
    paciente = await Paciente.findByPk(req.params.id, {
      include: [{ model: ContactoEmergencia, include: [{ model: Parentesco, as: 'Parentesco' }] }],
    });

    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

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

    if (nombre_contacto.trim().length > 255 ||
        telefono.trim().length > 255 ||
        relacion.trim().length > 255) {
      return res.status(400).render('pacientes/contactos', {
        mainClass: '',
        paciente,
        error: 'Los datos del contacto no pueden superar los 255 caracteres.',
        valores: req.body,
      });
    }

    // 3FN: la relación (Madre, Padre, Cónyuge…) se guarda una sola vez en el
    // catálogo `parentesco`; si es un valor nuevo, se agrega al catálogo.
    const parentesco = await catalogoParentesco(relacion.trim());
    await ContactoEmergencia.create({
      id_paciente: paciente.id_paciente,
      nombre_contacto: nombre_contacto.trim(),
      telefono: telefono.trim(),
      id_parentesco: parentesco.id_parentesco,
    });

    res.redirect(`/pacientes/${paciente.id_paciente}/contactos`);
  } catch (error) {
    console.error('Error al crear el contacto de emergencia:', error);
    if (paciente) {
      return res.status(400).render('pacientes/contactos', {
        mainClass: '',
        paciente,
        error: 'No se pudo guardar el contacto de emergencia. Intentá nuevamente.',
        valores: req.body,
      });
    }
    return res.redirect(`/pacientes/${req.params.id}/contactos`);
  }
};

const eliminarContacto = async (req, res) => {
  const { id, idContacto } = req.params;

  try {
    const contacto = await ContactoEmergencia.findByPk(idContacto);

    if (!contacto || Number(contacto.id_paciente) !== Number(id)) {
      return mostrarContactosError(res, id, 'No se encontró el contacto de emergencia para eliminar.');
    }

    await contacto.destroy();

    res.redirect(`/pacientes/${id}/contactos`);
  } catch (error) {
    console.error('Error al eliminar el contacto de emergencia:', error);
    return mostrarContactosError(res, id, 'No se pudo eliminar el contacto de emergencia. Intentá nuevamente.');
  }
};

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

    // Si el NN tenía los datos verificados, el paciente real también queda
    // verificado. OJO: NO se cambia el estado del paciente real: identificar
    // nunca debe reactivar (por silencio) a un paciente dado de baja.
    const nn = await Paciente.findByPk(idNn, { transaction });
    const real = await Paciente.findByPk(idReal, { transaction });

    if (real) {
      await real.update(
        {
          alergias_verificadas:
            real.alergias_verificadas || (nn ? nn.alergias_verificadas : false),
          fecha_verificacion_alergias:
            real.fecha_verificacion_alergias ||
            (nn ? nn.fecha_verificacion_alergias : null),
          antecedentes_verificados:
            real.antecedentes_verificados || (nn ? nn.antecedentes_verificados : false),
          fecha_verificacion_antecedentes:
            real.fecha_verificacion_antecedentes ||
            (nn ? nn.fecha_verificacion_antecedentes : null),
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
  // Fecha local: new Date('AAAA-MM-DD') corre un día por la zona horaria.
  const partesFecha = (body.fecha_nacimiento || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const fecha = body.fecha_nacimiento
    ? (partesFecha
        ? new Date(+partesFecha[1], +partesFecha[2] - 1, +partesFecha[3])
        : new Date(body.fecha_nacimiento))
    : null;
  const direccion = (body.direccion || '').trim();
  const telefono = (body.telefono || '').trim();

  if (nombre.length < 2 || !/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/.test(nombre)) {
    return 'El nombre debe tener al menos 2 caracteres y solo letras.';
  }
  if (apellido.length < 2 || !/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/.test(apellido)) {
    return 'El apellido debe tener al menos 2 caracteres y solo letras.';
  }
  if (!['Femenino', 'Masculino'].includes(sexo)) {
    return 'Seleccioná el sexo del paciente.';
  }
  if (!fecha || Number.isNaN(fecha.getTime())) {
    return 'La fecha de nacimiento es inválida.';
  }
  if (fecha > new Date()) {
    return 'La fecha de nacimiento no puede ser posterior a hoy.';
  }
  if (!direccion) return 'La dirección es obligatoria.';
  if (telefono && !/^\d[\d\s-]{5,14}$/.test(telefono)) {
    return 'El teléfono debe tener entre 6 y 15 caracteres y solo puede contener números, espacios o guiones.';
  }

  return null;
};

// Muestra el formulario para identificar a un paciente NN.
const mostrarFormularioIdentificacion = async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    // Un paciente inactivo (baja lógica) no se identifica: primero hay que reactivarlo.
    if (!paciente.estado) {
      return res.redirect(`/pacientes?error=${encodeURIComponent('El paciente está inactivo (baja lógica). Reactivalo desde el listado antes de identificarlo.')}`);
    }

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
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar la identificación' });
  }
};

// Identifica al paciente NN por DNI y fusiona (o completa) sus datos.
const identificarPaciente = async (req, res) => {
  try {
    const nn = await Paciente.findByPk(req.params.id);
    if (!nn) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Paciente no encontrado' });

    // Un paciente inactivo (baja lógica) no se identifica: primero hay que reactivarlo.
    if (!nn.estado) {
      return res.redirect(`/pacientes?error=${encodeURIComponent('El paciente está inactivo (baja lógica). Reactivalo desde el listado antes de identificarlo.')}`);
    }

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

      // No se identifica contra pacientes dados de baja (baja lógica):
      // fusionar con ellos además los reactivaría sin que nadie lo pida.
      if (!pacienteExistente.estado) {
        return render({
          error: 'Ese DNI pertenece a un paciente inactivo (baja lógica). Reactivalo desde el listado de pacientes antes de identificar al NN.',
          status: 400,
        });
      }

      // No se permite fusionar si el paciente real ya tiene una admisión en uso
      // o una internación activa: quedarían dos activas al mismo tiempo.
      const internacionActiva = await internacionActivaDe(pacienteExistente.id_paciente);
      const admision = await admisionEnUsoDe(pacienteExistente.id_paciente);
      if (internacionActiva || admision) {
        return render({
          error: 'No se puede identificar al paciente: el paciente con ese DNI ya tiene una admisión o internación activa. Resolvela antes de fusionar los registros.',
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
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al identificar al paciente' });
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
