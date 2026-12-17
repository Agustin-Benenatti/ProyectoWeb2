const Medico = require('../models/MedicoModels');
const Enfermero = require('../models/EnfermeroModels');
const Recepcionista = require('../models/RecepcionistaModels');
const Especializacion = require('../models/EspecializacionModels');
const Usuario = require('../models/UsuarioModels');
const Internacion = require('../models/InternacionModels');
const ParteMedico = require('../models/ParteMedicoModels');
const Estudio = require('../models/EstudioModels');
const IndicacionEnfermeria = require('../models/IndicacionEnfermeriaModels');
const EvaluacionEnfermeria = require('../models/EvaluacionEnfermeriaModels');
const sequelize = require('../config/db');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');


const MODELOS_PERSONAL = [Medico, Enfermero, Recepcionista];

// Configuración de cada tipo de personal: modelo, campos del formulario y columnas del listado
const CONFIG = {
  medicos: {
    modelo: Medico,
    singular: 'Médico',
    plural: 'Médicos',
    primaryKey: 'id_medico',
    usuarioForeignKey: 'id_medico',
    include: [
      { model: Especializacion },
      { model: Usuario, attributes: ['email'] },
    ],
    orden: [['apellido', 'ASC'], ['nombre', 'ASC']],
    campos: [
      { name: 'nombre', label: 'Nombre', type: 'text', required: true },
      { name: 'apellido', label: 'Apellido', type: 'text', required: true },
      { name: 'documento', label: 'Documento', type: 'text', required: true },
      { name: 'email', label: 'Correo electrónico', type: 'email', required: true },
      { name: 'celular', label: 'Número de celular', type: 'tel', required: true },
      { name: 'nro_matricula', label: 'Nro. de matrícula', type: 'number', required: true, soloCreacion: true },
      {
        name: 'id_especializacion',
        label: 'Especialización',
        type: 'select',
        required: true,
        opciones: async () => {
          const especializaciones = await Especializacion.findAll({
            order: [['nombre_especializacion', 'ASC']],
          });
          return especializaciones.map((e) => ({
            value: e.id_especializacion,
            label: e.nombre_especializacion,
          }));
        },
      },
      {
        name: 'password',
        label: 'Contraseña inicial',
        type: 'password',
        required: true,
        noModelo: true,
        soloCreacion: true,
        ocultarEnEdicion: true,
      },
    ],
    columnas: [
      { label: 'Nombre', value: (r) => r.nombre },
      { label: 'Apellido', value: (r) => r.apellido },
      { label: 'Documento', value: (r) => r.documento },
      { label: 'Email', value: (r) => (r.Usuario ? r.Usuario.email : '—') },
      { label: 'Celular', value: (r) => r.celular },
      { label: 'Matrícula', value: (r) => r.nro_matricula },
      {
        label: 'Especialización',
        value: (r) => (r.Especializacion ? r.Especializacion.nombre_especializacion : '—'),
      },
    ],
  },

  enfermeros: {
    modelo: Enfermero,
    singular: 'Enfermero',
    plural: 'Enfermeros',
    primaryKey: 'id_enfermero',
    usuarioForeignKey: 'id_enfermero',
    include: [{ model: Usuario, attributes: ['email'] }],
    orden: [['apellido', 'ASC'], ['nombre', 'ASC']],
    campos: [
      { name: 'nombre', label: 'Nombre', type: 'text', required: true },
      { name: 'apellido', label: 'Apellido', type: 'text', required: true },
      { name: 'documento', label: 'Documento', type: 'text', required: true },
      { name: 'email', label: 'Correo electrónico', type: 'email', required: true },
      { name: 'celular', label: 'Número de celular', type: 'tel', required: true },
      { name: 'nro_matricula', label: 'Nro. de matrícula', type: 'number', required: true, soloCreacion: true },
      {
        name: 'password',
        label: 'Contraseña inicial',
        type: 'password',
        required: true,
        noModelo: true,
        soloCreacion: true,
        ocultarEnEdicion: true,
      },
    ],
    columnas: [
      { label: 'Nombre', value: (r) => r.nombre },
      { label: 'Apellido', value: (r) => r.apellido },
      { label: 'Documento', value: (r) => r.documento },
      { label: 'Email', value: (r) => (r.Usuario ? r.Usuario.email : '—') },
      { label: 'Celular', value: (r) => r.celular },
      { label: 'Matrícula', value: (r) => r.nro_matricula },
    ],
  },

  recepcionistas: {
    modelo: Recepcionista,
    singular: 'Recepcionista',
    plural: 'Recepcionistas',
    primaryKey: 'id_recepcionista',
    usuarioForeignKey: 'id_recepcionista',
    include: [{ model: Usuario, attributes: ['email'] }],
    orden: [['apellido', 'ASC'], ['nombre', 'ASC']],
    campos: [
      { name: 'nombre', label: 'Nombre', type: 'text', required: true },
      { name: 'apellido', label: 'Apellido', type: 'text', required: true },
      { name: 'documento', label: 'Documento', type: 'text', required: true },
      { name: 'email', label: 'Correo electrónico', type: 'email', required: true },
      { name: 'celular', label: 'Número de celular', type: 'tel', required: true },
      {
        name: 'password',
        label: 'Contraseña inicial',
        type: 'password',
        required: true,
        noModelo: true,
        soloCreacion: true,
        ocultarEnEdicion: true,
      },
    ],
    columnas: [
      { label: 'Nombre', value: (r) => r.nombre },
      { label: 'Apellido', value: (r) => r.apellido },
      { label: 'Documento', value: (r) => r.documento },
      { label: 'Email', value: (r) => (r.Usuario ? r.Usuario.email : '—') },
      { label: 'Celular', value: (r) => r.celular },
    ],
  },
};

const resolverTipo = (req, res) => {
  const tipo = req.params.tipo;
  const cfg = CONFIG[tipo];
  if (!cfg) {
    res.status(404).render('errores/404');
    return null;
  }
  return { tipo, cfg };
};

const construirDatos = (cfg, body, esEdicion = false) => {
  const datos = {};
  for (const campo of cfg.campos) {
    if (campo.noModelo) continue;

    // Los campos marcados como "solo creación" (matrícula) no se modifican al editar.
    if (esEdicion && campo.soloCreacion) continue;

    let valor = body[campo.name];
    if (typeof valor === 'string') valor = valor.trim();

    // El documento se normaliza sin puntos ejemplo ("35.123.456" → "35123456").
    if (campo.name === 'documento' && typeof valor === 'string') {
      valor = valor.replace(/\./g, '');
    }

    if (campo.type === 'number') {
      valor = valor === '' || valor === null || valor === undefined ? null : Number(valor);
    }
    datos[campo.name] = valor;
  }
  return datos;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOCUMENTO_REGEX = /^\d{7,10}$/;
const CELULAR_REGEX = /^\d[\d\s-]{5,14}$/;

const validar = (cfg, datos, esEdicion = false) => {
  for (const campo of cfg.campos) {
    if (campo.noModelo) continue;
    if (esEdicion && campo.soloCreacion) continue;

    const valor = datos[campo.name];
    const vacio = valor === '' || valor === null || valor === undefined;

    if (campo.required && vacio) {
      return `El campo "${campo.label}" es obligatorio.`;
    }
    if (campo.type === 'number' && valor !== null && Number.isNaN(valor)) {
      return `El campo "${campo.label}" debe ser numérico.`;
    }
    if (campo.type === 'email' && !EMAIL_REGEX.test(valor || '')) {
      return `El campo "${campo.label}" debe ser un email válido.`;
    }
    if (campo.name === 'documento' && !vacio && !DOCUMENTO_REGEX.test(valor)) {
      return `El campo "${campo.label}" debe tener entre 7 y 10 dígitos numéricos (sin puntos ni espacios).`;
    }
    if (campo.name === 'celular' && !vacio && !CELULAR_REGEX.test(valor)) {
      return `El campo "${campo.label}" debe ser un número de celular válido (solo dígitos, espacios o guiones).`;
    }
    if (campo.name === 'nro_matricula' && !vacio && (!Number.isInteger(valor) || valor <= 0)) {
      return `El campo "${campo.label}" debe ser un número entero mayor a 0.`;
    }
  }
  return null;
};

// Verifica que el documento no exista en ningún tipo de personal.
const buscarDuplicadoGlobal = async (campo, valor, modeloActual = null, idActual = null) => {
  if (valor === undefined || valor === null || valor === '') return null;

  for (const modelo of MODELOS_PERSONAL) {
    const where = { [campo]: valor };
    if (modelo === modeloActual && idActual) {
      where[modelo.primaryKeyAttribute] = { [Op.ne]: idActual };
    }
    const existente = await modelo.findOne({ where });
    if (existente) return modelo;
  }
  return null;
};

// La matrícula debe ser única dentro de su propia tabla profesional
// (los médicos comparten numeración entre médicos, los enfermeros entre enfermeros).
const buscarMatriculaDuplicada = async (modelo, valor, idActual = null) => {
  if (valor === undefined || valor === null || valor === '') return null;

  const where = { nro_matricula: valor };
  if (idActual) {
    where[modelo.primaryKeyAttribute] = { [Op.ne]: idActual };
  }
  return modelo.findOne({ where });
};

// Traduce una violación de unicidad al campo concreto que la originó.
const mensajeErrorUnico = (e, cfg) => {
  if (!e || e.name !== 'SequelizeUniqueConstraintError') return null;

  const camposUnicos = (e.errors || []).map((err) => err.path || '').filter(Boolean);
  if (camposUnicos.includes('nro_matricula')) {
    return `Ya existe un ${cfg.singular.toLowerCase()} con ese Nro. de matrícula.`;
  }
  if (camposUnicos.includes('documento')) {
    return `Ya existe un ${cfg.singular.toLowerCase()} con ese documento.`;
  }
  if (camposUnicos.includes('email')) {
    return 'Ese email ya está en uso por otra cuenta de usuario.';
  }
  return `Ya existe un ${cfg.singular.toLowerCase()} con ese dato único (documento o matrícula).`;
};

// Motivos operativos que impiden dar de baja a un miembro del personal:
// no se lo desactiva mientras tenga trabajo clínico pendiente a su cargo.
const bloqueosBaja = async (tipo, registro) => {
  const motivos = [];

  if (tipo === 'medicos') {
    const idMedico = registro.id_medico;

    // Internaciones activas con partes o estudios del médico a su cargo.
    const [partesEnInternacionActiva, estudiosEnInternacionActiva] = await Promise.all([
      ParteMedico.count({
        where: { id_medico: idMedico },
        include: [{ model: Internacion, where: { estado: true }, required: true, attributes: [] }],
      }),
      Estudio.count({
        where: { id_medico: idMedico },
        include: [{ model: Internacion, where: { estado: true }, required: true, attributes: [] }],
      }),
    ]);

    const [partesSinAnular, estudiosSinAnular] = await Promise.all([
      ParteMedico.count({ where: { id_medico: idMedico, estado: { [Op.ne]: 'anulada' } } }),
      Estudio.count({ where: { id_medico: idMedico, estado: { [Op.ne]: 'anulado' } } }),
    ]);

    if (partesEnInternacionActiva + estudiosEnInternacionActiva > 0) {
      motivos.push('tiene internaciones activas a su cargo.');
    }
    if (partesSinAnular > 0) {
      motivos.push(`tiene ${partesSinAnular} parte(s) médico(s) sin anular.`);
    }
    if (estudiosSinAnular > 0) {
      motivos.push(`tiene ${estudiosSinAnular} estudio(s) sin anular.`);
    }
  }

  if (tipo === 'enfermeros') {
    const idEnfermero = registro.id_enfermero;

    const [indicacionesPendientes, evaluacionesActivas] = await Promise.all([
      IndicacionEnfermeria.count({ where: { id_enfermero: idEnfermero, estado: 'pendiente' } }),
      EvaluacionEnfermeria.count({ where: { id_enfermero: idEnfermero, estado: 'activa' } }),
    ]);

    if (indicacionesPendientes > 0) {
      motivos.push(`tiene ${indicacionesPendientes} indicación(es) de enfermería pendientes.`);
    }
    if (evaluacionesActivas > 0) {
      motivos.push(`tiene ${evaluacionesActivas} evaluación(es) de enfermería activas.`);
    }
  }

  return motivos;
};

const renderFormulario = async (res, tipo, cfg, opciones = {}) => {
  const { registro = null, valores = null, error = null, status = 200 } = opciones;

  const camposBase = registro
    ? cfg.campos.filter((campo) => !campo.ocultarEnEdicion)
    : cfg.campos;

  const campos = await Promise.all(
    camposBase.map(async (campo) => ({
      ...campo,
      opciones: campo.opciones ? await campo.opciones() : null,
    }))
  );

  const valoresFormulario = { ...(valores || {}) };
  if (!valores && registro) {
    for (const campo of cfg.campos) {
      valoresFormulario[campo.name] = registro[campo.name];
    }

    // El email no se guarda en la ficha del personal: se toma de la cuenta de usuario vinculada.
    const usuario = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });
    if (usuario) valoresFormulario.email = usuario.email;
  }

  res.status(status).render('personal/formulario', {
    mainClass: '',
    tipo,
    singular: cfg.singular,
    esEdicion: !!registro,
    registroId: registro ? registro[cfg.primaryKey] : null,
    campos,
    valores: valoresFormulario,
    error,
  });
};

const index = async (req, res) => {
  try {
    const secciones = await obtenerSecciones();

    res.render('personal/lista', {
      mainClass: '',
      secciones,
      mensajeExito: req.query.exito || null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al listar el personal:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el personal' });
  }
};

const obtenerSecciones = async () => {
  const secciones = [];

  for (const [tipo, cfg] of Object.entries(CONFIG)) {
    const registros = await cfg.modelo.findAll({
      include: cfg.include,
      order: cfg.orden,
    });

    secciones.push({
      tipo,
      singular: cfg.singular,
      plural: cfg.plural,
      columnas: cfg.columnas.map((c) => c.label),
      filas: registros.map((registro) => ({
        id: registro[cfg.primaryKey],
        valores: cfg.columnas.map((c) => c.value(registro)),
        estado: registro.estado,
      })),
    });
  }

  return secciones;
};

// Muestra el formulario para que el administrador defina la contraseña temporal.
const mostrarFormularioReset = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) {
      return res.redirect(`/admin/personal?error=${encodeURIComponent('Registro de personal no encontrado.')}`);
    }

    const usuario = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });

    if (!usuario) {
      return res.redirect(
        `/admin/personal?error=${encodeURIComponent(`El ${cfg.singular.toLowerCase()} ${registro.nombre} ${registro.apellido} no tiene una cuenta de acceso asignada.`)}#${tipo}`
      );
    }

    res.render('personal/reset-password', {
      mainClass: '',
      tipo,
      singular: cfg.singular,
      registroId: registro[cfg.primaryKey],
      registro,
      cuenta: usuario,
      error: null,
    });
  } catch (error) {
    console.error('Error al cargar el formulario de restablecimiento:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el formulario de restablecimiento' });
  }
};

// Restablece la contraseña de la cuenta de acceso con una contraseña temporal
// definida por el administrador (misma política que al crear el personal):
// se fuerza el cambio al ingresar y se cierran las sesiones activas.
const restablecerPassword = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) {
      return res.redirect(`/admin/personal?error=${encodeURIComponent('Registro de personal no encontrado.')}`);
    }

    const usuario = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });

    if (!usuario) {
      return res.redirect(
        `/admin/personal?error=${encodeURIComponent(`El ${cfg.singular.toLowerCase()} ${registro.nombre} ${registro.apellido} no tiene una cuenta de acceso asignada.`)}#${tipo}`
      );
    }

    const renderError = (mensaje) => res.status(400).render('personal/reset-password', {
      mainClass: '',
      tipo,
      singular: cfg.singular,
      registroId: registro[cfg.primaryKey],
      registro,
      cuenta: usuario,
      error: mensaje,
    });

    const password = (req.body.password || '').trim();
    if (!password) {
      return renderError('La contraseña temporal es obligatoria.');
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      return renderError('La contraseña temporal debe tener al menos 8 caracteres, con al menos una letra y un número.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await usuario.update({
      password: passwordHash,
      debe_cambiar_password: true,
    });
    // Revoca las sesiones abiertas: todo JWT emitido antes queda inválido.
    await usuario.increment('session_version');

    res.redirect(
      `/admin/personal?exito=${encodeURIComponent('Contraseña restablecida correctamente. Comunicá la nueva contraseña al usuario: deberá cambiarla al ingresar.') }#${tipo}`
    );
  } catch (error) {
    console.error('Error al restablecer la contraseña:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al restablecer la contraseña' });
  }
};

const mostrarFormulario = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    if (req.params.id) {
      const registro = await cfg.modelo.findByPk(req.params.id);
      if (!registro) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Registro no encontrado' });
      return await renderFormulario(res, tipo, cfg, { registro });
    }

    return await renderFormulario(res, tipo, cfg);
  } catch (error) {
    console.error('Error al mostrar el formulario de personal:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el formulario' });
  }
};

const crear = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  const datos = construirDatos(cfg, req.body);
  const error = validar(cfg, datos);
  if (error) {
    return renderFormulario(res, tipo, cfg, { valores: req.body, error, status: 400 });
  }

  // El documento debe ser único entre todo el personal.
  // (El email se valida contra las cuentas de usuario más abajo.)
  const duplicadoDocumento = await buscarDuplicadoGlobal('documento', datos.documento);
  if (duplicadoDocumento) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: 'Ya existe un registro con ese documento.',
      status: 400,
    });
  }

  // La matrícula debe ser única entre los profesionales del mismo tipo.
  const matriculaDuplicada = await buscarMatriculaDuplicada(cfg.modelo, datos.nro_matricula);
  if (matriculaDuplicada) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: `Ya existe un ${cfg.singular.toLowerCase()} con ese Nro. de matrícula.`,
      status: 400,
    });
  }

  // El email no puede coincidir con el de otra cuenta de usuario.
  const cuentaConEmail = await Usuario.findOne({ where: { email: datos.email } });
  if (cuentaConEmail) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: 'Ese email ya está en uso por otra cuenta de usuario.',
      status: 400,
    });
  }

  // Contraseña inicial de la cuenta de login.
  const password = (req.body.password || '').trim();
  if (!password) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: 'La contraseña inicial es obligatoria.',
      status: 400,
    });
  }
  if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: 'La contraseña inicial debe tener al menos 8 caracteres, con al menos una letra y un número.',
      status: 400,
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    // Creamos el registro de personal y su cuenta de usuario en una sola transacción.
    // El email no se guarda en la ficha del personal: vive solo en la cuenta de usuario.
    await sequelize.transaction(async (transaction) => {
      const { email: emailCuenta, ...datosPersonal } = datos;
      const nuevo = await cfg.modelo.create(datosPersonal, { transaction });

      await Usuario.create(
        {
          email: emailCuenta,
          password: passwordHash,
          [cfg.usuarioForeignKey]: nuevo[cfg.primaryKey],
          debe_cambiar_password: true,
          estado: true,
        },
        { transaction }
      );
    });

    res.redirect(
      `/admin/personal?exito=${encodeURIComponent(`${cfg.singular} creado correctamente con su cuenta de acceso.`)}#${tipo}`
    );
  } catch (e) {
    if (e.name !== 'SequelizeUniqueConstraintError') {
      console.error('Error al crear personal:', e);
    }
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: mensajeErrorUnico(e, cfg) || 'No se pudo crear el registro.',
      status: 400,
    });
  }
};

const actualizar = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Registro no encontrado' });

    const datos = construirDatos(cfg, req.body, true);
    const error = validar(cfg, datos, true);
    if (error) {
      return renderFormulario(res, tipo, cfg, { registro, valores: req.body, error, status: 400 });
    }

    // El documento debe ser único entre todo el personal.
    // (El email se valida contra las cuentas de usuario más abajo.)
    const duplicadoDocumento = await buscarDuplicadoGlobal(
      'documento',
      datos.documento,
      cfg.modelo,
      registro[cfg.primaryKey]
    );
    if (duplicadoDocumento) {
      return renderFormulario(res, tipo, cfg, {
        registro,
        valores: req.body,
        error: 'Ya existe un registro con ese documento.',
        status: 400,
      });
    }

    // La matrícula debe ser única entre los profesionales del mismo tipo.
    const matriculaDuplicada = await buscarMatriculaDuplicada(
      cfg.modelo,
      datos.nro_matricula,
      registro[cfg.primaryKey]
    );
    if (matriculaDuplicada) {
      return renderFormulario(res, tipo, cfg, {
        registro,
        valores: req.body,
        error: `Ya existe un ${cfg.singular.toLowerCase()} con ese Nro. de matrícula.`,
        status: 400,
      });
    }

    // El email del formulario es el de la cuenta de usuario: si cambia, se actualiza
    // solo ahí (es el único lugar donde se guarda).
    const usuarioVinculado = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });

    const cuentaConEmail = await Usuario.findOne({ where: { email: datos.email } });
    if (
      cuentaConEmail &&
      (!usuarioVinculado || cuentaConEmail.id_usuario !== usuarioVinculado.id_usuario)
    ) {
      return renderFormulario(res, tipo, cfg, {
        registro,
        valores: req.body,
        error: 'Ese email ya está en uso por otra cuenta de usuario.',
        status: 400,
      });
    }

    await sequelize.transaction(async (transaction) => {
      // El email no se guarda en la ficha del personal: vive solo en la cuenta de usuario.
      const { email: emailCuenta, ...datosPersonal } = datos;
      await registro.update(datosPersonal, { transaction });

      if (usuarioVinculado && emailCuenta && emailCuenta !== usuarioVinculado.email) {
        await usuarioVinculado.update({ email: emailCuenta }, { transaction });
      }
    });

    res.redirect(
      `/admin/personal?exito=${encodeURIComponent(`${cfg.singular} actualizado correctamente.`)}#${tipo}`
    );
  } catch (e) {
    if (e.name === 'SequelizeUniqueConstraintError') {
      const registro = await cfg.modelo.findByPk(req.params.id);
      return renderFormulario(res, tipo, cfg, {
        registro,
        valores: req.body,
        error: mensajeErrorUnico(e, cfg) || 'No se pudo actualizar el registro.',
        status: 400,
      });
    }
    console.error('Error al actualizar personal:', e);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al actualizar el registro' });
  }
};

const cambiarEstado = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Registro no encontrado' });

    const nuevoEstado = !registro.estado;

    // Bajas: no se desactiva personal con trabajo clínico pendiente a su cargo.
    if (!nuevoEstado) {
      const motivos = await bloqueosBaja(tipo, registro);
      if (motivos.length > 0) {
        return res.redirect(
          `/admin/personal?error=${encodeURIComponent(`No se puede dar de baja al ${cfg.singular.toLowerCase()} ${registro.nombre} ${registro.apellido}: ${motivos.join(' ')}`)}#${tipo}`
        );
      }
    }

    // Si el personal tiene cuenta de usuario, también se activa/desactiva el acceso.
    const usuarioVinculado = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });

    await sequelize.transaction(async (transaction) => {
      await registro.update({ estado: nuevoEstado }, { transaction });
      if (usuarioVinculado) {
        await usuarioVinculado.update({ estado: nuevoEstado }, { transaction });
        // Al dar de baja se revocan también las sesiones abiertas del usuario.
        if (!nuevoEstado) {
          await usuarioVinculado.increment('session_version', { transaction });
        }
      }
    });

    const accion = nuevoEstado ? 'reactivado' : 'dado de baja';
    res.redirect(
      `/admin/personal?exito=${encodeURIComponent(`${cfg.singular} ${accion} correctamente.`)}#${tipo}`
    );
  } catch (error) {
    console.error('Error al cambiar el estado del personal:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cambiar el estado del registro' });
  }
};

module.exports = {
  index,
  mostrarFormulario,
  crear,
  actualizar,
  cambiarEstado,
  mostrarFormularioReset,
  restablecerPassword,
};
