const Medico = require('../models/MedicoModels');
const Enfermero = require('../models/EnfermeroModels');
const Recepcionista = require('../models/RecepcionistaModels');
const Especializacion = require('../models/EspecializacionModels');
const Usuario = require('../models/UsuarioModels');
const sequelize = require('../config/db');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');

// Para validar documento y email únicos entre todo el personal.
const MODELOS_PERSONAL = [Medico, Enfermero, Recepcionista];

// Configuración de cada tipo de personal: modelo, campos del formulario y columnas del listado.
const CONFIG = {
  medicos: {
    modelo: Medico,
    singular: 'Médico',
    plural: 'Médicos',
    primaryKey: 'id_medico',
    usuarioForeignKey: 'id_medico',
    rol: 'medico',
    include: [{ model: Especializacion }],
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
      { label: 'Email', value: (r) => r.email },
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
    rol: 'enfermero',
    include: [],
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
      { label: 'Email', value: (r) => r.email },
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
    rol: 'recepcionista',
    include: [],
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
      { label: 'Email', value: (r) => r.email },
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
    if (campo.type === 'number') {
      valor = valor === '' || valor === null || valor === undefined ? null : Number(valor);
    }
    datos[campo.name] = valor;
  }
  return datos;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validar = (cfg, datos, esEdicion = false) => {
  for (const campo of cfg.campos) {
    if (campo.noModelo) continue;
    if (esEdicion && campo.soloCreacion) continue;

    if (campo.required && (datos[campo.name] === '' || datos[campo.name] === null || datos[campo.name] === undefined)) {
      return `El campo "${campo.label}" es obligatorio.`;
    }
    if (campo.type === 'number' && datos[campo.name] !== null && Number.isNaN(datos[campo.name])) {
      return `El campo "${campo.label}" debe ser numérico.`;
    }
    if (campo.type === 'email' && !EMAIL_REGEX.test(datos[campo.name] || '')) {
      return `El campo "${campo.label}" debe ser un email válido.`;
    }
  }
  return null;
};

// Verifica que el documento/email no exista en ningún tipo de personal.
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

    res.render('personal/lista', {
      mainClass: '',
      secciones,
      mensajeExito: req.query.exito || null,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al listar el personal:', error);
    res.status(500).send('Error al cargar el personal');
  }
};

const mostrarFormulario = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    if (req.params.id) {
      const registro = await cfg.modelo.findByPk(req.params.id);
      if (!registro) return res.status(404).send('Registro no encontrado');
      return await renderFormulario(res, tipo, cfg, { registro });
    }

    return await renderFormulario(res, tipo, cfg);
  } catch (error) {
    console.error('Error al mostrar el formulario de personal:', error);
    res.status(500).send('Error al cargar el formulario');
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

  // Documento y email deben ser únicos entre todo el personal.
  for (const campo of cfg.campos) {
    if (campo.name !== 'documento' && campo.name !== 'email') continue;
    const duplicado = await buscarDuplicadoGlobal(campo.name, datos[campo.name]);
    if (duplicado) {
      return renderFormulario(res, tipo, cfg, {
        valores: req.body,
        error: `Ya existe un registro con ese ${campo.label.toLowerCase()}.`,
        status: 400,
      });
    }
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
  if (password.length < 6) {
    return renderFormulario(res, tipo, cfg, {
      valores: req.body,
      error: 'La contraseña inicial debe tener al menos 6 caracteres.',
      status: 400,
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    // Creamos el registro de personal y su cuenta de usuario en una sola transacción.
    await sequelize.transaction(async (transaction) => {
      const nuevo = await cfg.modelo.create(datos, { transaction });

      await Usuario.create(
        {
          email: datos.email,
          password: passwordHash,
          rol: cfg.rol,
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
    const mensaje =
      e.name === 'SequelizeUniqueConstraintError'
        ? `Ya existe un ${cfg.singular.toLowerCase()} con ese dato único (documento, email o matrícula).`
        : 'No se pudo crear el registro.';
    return renderFormulario(res, tipo, cfg, { valores: req.body, error: mensaje, status: 400 });
  }
};

const actualizar = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) return res.status(404).send('Registro no encontrado');

    const datos = construirDatos(cfg, req.body, true);
    const error = validar(cfg, datos, true);
    if (error) {
      return renderFormulario(res, tipo, cfg, { registro, valores: req.body, error, status: 400 });
    }

    // Documento y email deben ser únicos entre todo el personal.
    for (const campo of cfg.campos) {
      if (campo.name !== 'documento' && campo.name !== 'email') continue;
      const duplicado = await buscarDuplicadoGlobal(
        campo.name,
        datos[campo.name],
        cfg.modelo,
        registro[cfg.primaryKey]
      );
      if (duplicado) {
        return renderFormulario(res, tipo, cfg, {
          registro,
          valores: req.body,
          error: `Ya existe un registro con ese ${campo.label.toLowerCase()}.`,
          status: 400,
        });
      }
    }

    // El email del personal es el mismo que usa para iniciar sesión:
    // si cambia, actualizamos también la cuenta de usuario vinculada.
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
      await registro.update(datos, { transaction });

      if (usuarioVinculado && datos.email && datos.email !== usuarioVinculado.email) {
        await usuarioVinculado.update({ email: datos.email }, { transaction });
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
        error: `Ya existe un ${cfg.singular.toLowerCase()} con ese dato único (documento, email o matrícula).`,
        status: 400,
      });
    }
    console.error('Error al actualizar personal:', e);
    res.status(500).send('Error al actualizar el registro');
  }
};

const cambiarEstado = async (req, res) => {
  const resuelto = resolverTipo(req, res);
  if (!resuelto) return;
  const { tipo, cfg } = resuelto;

  try {
    const registro = await cfg.modelo.findByPk(req.params.id);
    if (!registro) return res.status(404).send('Registro no encontrado');

    const nuevoEstado = !registro.estado;

    // Si el personal tiene cuenta de usuario, también se activa/desactiva el acceso.
    const usuarioVinculado = await Usuario.findOne({
      where: { [cfg.usuarioForeignKey]: registro[cfg.primaryKey] },
    });

    await sequelize.transaction(async (transaction) => {
      await registro.update({ estado: nuevoEstado }, { transaction });
      if (usuarioVinculado) {
        await usuarioVinculado.update({ estado: nuevoEstado }, { transaction });
      }
    });

    const accion = nuevoEstado ? 'reactivado' : 'dado de baja';
    res.redirect(
      `/admin/personal?exito=${encodeURIComponent(`${cfg.singular} ${accion} correctamente.`)}#${tipo}`
    );
  } catch (error) {
    console.error('Error al cambiar el estado del personal:', error);
    res.status(500).send('Error al cambiar el estado del registro');
  }
};

module.exports = {
  index,
  mostrarFormulario,
  crear,
  actualizar,
  cambiarEstado,
};
