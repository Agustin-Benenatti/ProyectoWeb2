const TipoAdmision = require('../models/TipoAdmisionModels');
const Paciente = require('../models/PacienteModels');
const Admision = require('../models/AdmisionModels');
const ObraSocial = require('../models/ObraSocialModels');
const Internacion = require('../models/InternacionModels'); 
const sequelize = require('../config/db');
const { where: sqlWhere, fn, col, Op, QueryTypes } = require('sequelize');

// Mostrar panel de admisión
const mostrarPanel = (req, res) => {
  res.render('admision/panel', { mainClass: '' });
};

// Mostrar formulario de admision
const mostrarFormulario = async (req, res) => {
  try {
    // Con ?dni= se busca automáticamente (p. ej. al volver de reactivar a un
    // paciente: /admision/nueva?dni=44556677&reactivado=1).
    const dniAuto = String(req.query.dni || '').replace(/\./g, '').trim();
    if (dniAuto) {
      const mensajeExito = req.query.reactivado
        ? 'Paciente reactivado correctamente. Ya podés generar la admisión.'
        : null;
      return await renderBusquedaPaciente(res, dniAuto, mensajeExito);
    }

    const tiposAdmision = await TipoAdmision.findAll();
    const mensajeExito = req.query.exito ? 'Admisión creada correctamente.' : null;
    const mensaje = req.query.error || null;

    res.render('admision/nueva', { mainClass: '', tiposAdmision, mensajeExito, mensaje });
  } catch (error) {
    console.error('Error al cargar formulario de admision:', error);
    res.status(500).render('admision/nueva', {
      mainClass: '',
      tiposAdmision: [],
      mensaje: 'Error al cargar el formulario de admisión. Intentá nuevamente.',
    });
  }
};

// Buscar paciente por DNI
// Devuelve la admisión activa que el paciente tiene "en uso": sin internación
// (admitido o programada) o con internación activa. Las admisiones cuya
// internación ya fue dada de alta no cuentan como ocupadas.
const admisionEnUsoDe = async (idPaciente, transaction = null) => {
  const admisiones = await Admision.findAll({
    where: { id_paciente: idPaciente, estado: true },
    include: [{ model: Internacion, required: false }],
    transaction,
  });

  return admisiones.find((adm) => !adm.Internacion || adm.Internacion.estado) || null;
};

const mensajeAdmisionEnUso = (admision) =>
  admision.Internacion
    ? 'El paciente ya está internado. No se puede generar una nueva admisión.'
    : 'El paciente ya tiene una admisión activa. Cancelala antes de generar una nueva.';

// Renderiza el resultado de buscar un DNI en la admisión: paciente activo →
// formulario de alta; inactivo → aviso con opción de reactivarlo; inexistente →
// opción de registrarlo. mensajeExito permite mostrar un aviso de confirmación
// (p. ej. al volver de reactivar al paciente).
const renderBusquedaPaciente = async (res, dni, mensajeExito = null) => {
  const paciente = await Paciente.findOne({
    where: sqlWhere(fn('REPLACE', col('dni'), '.', ''), dni),
  });
  const tiposAdmision = await TipoAdmision.findAll();

  if (paciente) {
    if (paciente.estado !== true) {
      const mensaje = `El paciente existe pero está inactivo: ${paciente.nombre} ${paciente.apellido} (DNI: ${paciente.dni}). No se puede generar una admisión; reactivalo con el botón de abajo.`;
      return res.render('admision/nueva', {
        mainClass: '',
        mensaje,
        tiposAdmision,
        paciente,
        dni: paciente.dni,
        ofrecerRegistro: false,
      });
    }

    const admisionEnUso = await admisionEnUsoDe(paciente.id_paciente);
    if (admisionEnUso) {
      return res.render('admision/nueva', {
        mainClass: '',
        mensaje: mensajeAdmisionEnUso(admisionEnUso),
        tiposAdmision,
        dni: paciente.dni,
        ofrecerRegistro: false,
      });
    }

    return res.render('admision/nueva', { mainClass: '', paciente, tiposAdmision, mensajeExito });
  }

  const mensaje = `Paciente no encontrado. ¿Desea registrarlo?`;
  return res.render('admision/nueva', { mainClass: '', mensaje, tiposAdmision, dni, ofrecerRegistro: true });
};

const buscarPaciente = async (req, res) => {
  try {
    const dni = String(req.body.dni || '').replace(/\./g, '').trim();
    await renderBusquedaPaciente(res, dni);
  } catch (error) {
    console.error('Error al buscar paciente:', error);
    res.status(500).render('admision/nueva', {
      mainClass: '',
      tiposAdmision: [],
      mensaje: 'Error al buscar el paciente. Intentá nuevamente.',
    });
  }
};

//Crear admision y redirigir a la consulta de admisiones
const crearAdmision = async (req, res) => {
  const { id_tipo_admision, id_paciente } = req.body;
  const fechaAdmision = req.body.fecha_admision
    ? new Date(req.body.fecha_admision)
    : new Date();

  const renderError = async (mensaje, paciente = null, status = 400, soloBuscar = false) => {
    const tiposAdmision = await TipoAdmision.findAll();
    return res.status(status).render('admision/nueva', {
      mainClass: '',
      tiposAdmision,
      mensaje,
      paciente: soloBuscar ? null : paciente,
      dni: paciente ? paciente.dni : req.body.dni,
      ofrecerRegistro: false,
    });
  };

  try {
    const paciente = await Paciente.findByPk(id_paciente);
    if (!paciente) {
      return renderError('El paciente seleccionado no existe.');
    }

    if (!paciente.estado) {
      return renderError('El paciente está inactivo. Reactivalo antes de generar una admisión.', paciente);
    }

    // Los pacientes NN no se admiten por este formulario: tienen su propio flujo.
    if (paciente.pacientenn) {
      return renderError(
        'Este paciente es NN (sin identificar). Su admisión se gestiona desde la opción de admisión NN.',
        paciente,
        400,
        true
      );
    }

    const tipo = await TipoAdmision.findByPk(id_tipo_admision);
    if (!tipo) {
      return renderError('Seleccioná un tipo de admisión válido.', paciente);
    }

    if (Number.isNaN(fechaAdmision.getTime())) {
      return renderError('La fecha de admisión es inválida.', paciente);
    }

    // La fecha no puede ser anterior a la actual (margen de 1 minuto por el
    // tiempo que lleva completar el formulario).
    if (fechaAdmision < new Date(Date.now() - 60 * 1000)) {
      return renderError('La fecha de admisión no puede ser anterior a la fecha y hora actual.', paciente);
    }

    // Las admisiones programadas pueden ser futuras, pero con un tope de 90 días.
    const maximaFechaAdmision = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    if (fechaAdmision > maximaFechaAdmision) {
      return renderError('La fecha de admisión no puede superar los 90 días desde la fecha actual.', paciente);
    }

    // El paciente no puede tener otra admisión en uso. Se bloquean sus
    // admisiones dentro de una transacción para que dos cargas simultáneas
    // no creen dos admisiones activas (evita el check-then-act).
    const resultado = await sequelize.transaction(async (transaction) => {
      await sequelize.query(
        'SELECT id_admision FROM admision WHERE id_paciente = ? AND estado = 1 FOR UPDATE',
        {
          replacements: [paciente.id_paciente],
          transaction,
          type: QueryTypes.SELECT,
        }
      );

      const admisionEnUso = await admisionEnUsoDe(paciente.id_paciente, transaction);
      if (admisionEnUso) {
        return { admisionEnUso };
      }

      // La admisión se crea activa. Si la fecha es futura, se muestra como "Programada".
      await Admision.create({
        fecha_admision: fechaAdmision,
        estado: true,
        id_tipo_admision: tipo.id_tipo_admision,
        id_paciente: paciente.id_paciente,
      }, { transaction });

      return { creada: true };
    });

    if (resultado.admisionEnUso) {
      return renderError(mensajeAdmisionEnUso(resultado.admisionEnUso), paciente, 400, true);
    }

    res.redirect('/admision/listaAdmisiones?exito=1');
  } catch (error) {
    console.error('Error al crear la admisión:', error);
    res.redirect(`/admision/nueva?error=${encodeURIComponent('Error al crear la admisión. Intentá nuevamente.')}`);
  }
};


// Muestro mi lista de pacientes con estado de admision "ADMITIDO" y sin internacion
const mostrarPacientesAdmitidos = async (req, res) => {
  try {
    const admisiones = await Admision.findAll({
      where:{estado: true},
      include: [
        {
          model: Internacion,
          required: false  
        },
        {
          model: Paciente,
          include: [ObraSocial]
        },
        TipoAdmision
      ],
      order: [['fecha_admision', 'ASC'], ['id_admision', 'ASC']],
    });

    // Filtrar admisiones que NO tienen internacion
    const admisionesSinInternacion = admisiones.filter(adm => !adm.Internacion);

    const mensajeExito = req.query.exito ? 'Admisión creada correctamente.' : null;

    res.render('admision/lista', {
      pacientes: admisionesSinInternacion,
      mensajeExito,
      mensajeError: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al obtener admisiones:', error);
    res.status(500).render('admision/lista', {
      pacientes: [],
      mensajeExito: null,
      mensajeError: 'Error al obtener las admisiones. Intentá nuevamente.',
    });
  }
};

// Hago la baja logica de una admision, le cambio el estado a "CANCELADO" y se me elimina de la 
// lista de pacientes "ADMITIDOS"
const darDeBajaAdmision = async (req, res) => {
  try {
    const { id } = req.params;
    const admision = await Admision.findByPk(id);

    if (!admision) {
      return res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('La admisión no existe.')}`);
    }

    if (!admision.estado) {
      return res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('La admisión ya está cancelada.')}`);
    }

    // No se puede cancelar una admisión con internación activa ni con una
    // internación ya dada de alta (episodio clínico cerrado). Solo se permite
    // cuando la internación fue cancelada (caso de paciente equivocado).
    const internacionActiva = await Internacion.findOne({
      where: { id_admision: id, estado: true },
    });

    if (internacionActiva) {
      return res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('No se puede cancelar una admisión con internación activa.')}`);
    }

    const internacionDadaDeAlta = await Internacion.findOne({
      where: {
        id_admision: id,
        fecha_salida: { [Op.ne]: null },
        motivo_cancelacion: null,
      },
    });

    if (internacionDadaDeAlta) {
      return res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('No se puede cancelar una admisión cuya internación ya fue dada de alta.')}`);
    }

    await admision.update({ estado: false });

    res.redirect('/admision/listaAdmisiones?exito=1');
  } catch (error) {
    console.error('Error al dar de baja la admisión:', error);
    res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('Error al dar de baja la admisión. Intentá nuevamente.')}`);
  }
};

// Mostrar formulario de admisión NN
const mostrarFormularioNN = async (req, res) => {
  try {
    const tiposAdmision = await TipoAdmision.findAll();
    const mensajeExito = req.query.exito ? 'Admisión NN creada correctamente.' : null;

    res.render('admision/nn', { tiposAdmision, mensajeExito, error: req.query.error || null });
  } catch (error) {
    console.error('Error al cargar formulario NN:', error);
    res.status(500).render('admision/nn', {
      tiposAdmision: [],
      mensajeExito: null,
      error: 'Error al cargar el formulario NN. Intentá nuevamente.',
    });
  }
};

//Admision para el paciente NN
const crearAdmisionNN = async (req, res) => {
  try {
    const tiposAdmision = await TipoAdmision.findAll();

    const tipo = await TipoAdmision.findByPk(req.body.id_tipo_admision);
    if (!tipo) {
      return res.status(400).render('admision/nn', {
        tiposAdmision,
        mensajeExito: null,
        error: 'Seleccioná un tipo de admisión válido.',
      });
    }

    // El sexo es obligatorio para respetar la separación por sexo en habitaciones.
    const sexo = req.body.sexo;
    if (!['Masculino', 'Femenino'].includes(sexo)) {
      return res.status(400).render('admision/nn', {
        tiposAdmision,
        mensajeExito: null,
        error: 'Seleccioná el sexo del paciente.',
      });
    }

    await sequelize.transaction(async (transaction) => {
      // Crear un paciente NN con datos genéricos.
      // Cada persona desconocida es una ficha distinta (para no mezclar
      // historiales) y su DNI provisorio es único y legible: NN-007, NN-014…
      // (el número es el de la ficha: nunca se repite ni se "rota").
      const pacienteNN = await Paciente.create({
        nombre: 'NN',
        apellido: 'NN',
        sexo,
        dni: 'NN-' + Date.now(), // provisorio, se reemplaza dentro de la transacción
        fecha_nacimiento: new Date(),
        direccion: 'Desconocida',
        telefono: '0000000000',
        pacientenn: true,
        estado: true
      }, { transaction });

      await pacienteNN.update({
        dni: 'NN-' + String(pacienteNN.id_paciente).padStart(3, '0'),
      }, { transaction });

      // Crear admisión para el paciente NN.
      await Admision.create({
        fecha_admision: new Date(),
        estado: true,
        id_tipo_admision: tipo.id_tipo_admision,
        id_paciente: pacienteNN.id_paciente
      }, { transaction });
    });

    res.redirect('/admision/listaAdmisiones?exito=1');
  } catch (error) {
    console.error('Error al crear admisión NN:', error);
    res.redirect(`/admision/nn?error=${encodeURIComponent('Error al crear la admisión NN. Intentá nuevamente.')}`);
  }
};

// Listado de pacientes NN pendientes de identificación
const mostrarNNPendientes = async (req, res) => {
  try {
    const pacientes = await Paciente.findAll({
      where: { pacientenn: true, estado: true },
      include: [
        {
          model: Admision,
          required: false,
          include: [{ model: TipoAdmision, attributes: ['nombre'] }],
        },
      ],
      order: [['id_paciente', 'DESC']],
    });

    res.render('admision/nn-pendientes', {
      mainClass: '',
      pacientes,
      error: req.query.error || null,
    });
  } catch (error) {
    console.error('Error al cargar los NN pendientes:', error);
    res.status(500).render('admision/nn-pendientes', {
      mainClass: '',
      pacientes: [],
      error: 'Error al cargar los pacientes NN pendientes. Intentá nuevamente.',
    });
  }
};

module.exports = {
  mostrarPanel,
  mostrarFormulario,
  buscarPaciente,
  crearAdmision,
  mostrarPacientesAdmitidos,
  darDeBajaAdmision,
  mostrarFormularioNN,
  crearAdmisionNN,
  mostrarNNPendientes,
};
