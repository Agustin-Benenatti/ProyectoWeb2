const TipoAdmision = require('../models/TipoAdmisionModels');
const Paciente = require('../models/PacienteModels');
const Admision = require('../models/AdmisionModels');
const ObraSocial = require('../models/ObraSocialModels');
const Internacion = require('../models/InternacionModels'); 
const sequelize = require('../config/db');
const { where: sqlWhere, fn, col } = require('sequelize');

// Mostrar panel de admisión
const mostrarPanel = (req, res) => {
  res.render('admision/panel', { mainClass: '' });
};

// Mostrar formulario de admision
const mostrarFormulario = async (req, res) => {
  try {
    const tiposAdmision = await TipoAdmision.findAll();
    const mensajeExito = req.query.exito ? 'Admisión creada correctamente.' : null;

    res.render('admision/nueva', { mainClass: '', tiposAdmision, mensajeExito});
  } catch (error) {
    console.error('Error al cargar formulario de admision:', error);
    res.status(500).send('Error al cargar formulario de admision');
  }
};

// Buscar paciente por DNI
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

const mensajeAdmisionEnUso = (admision) =>
  admision.Internacion
    ? 'El paciente ya está internado. No se puede generar una nueva admisión.'
    : 'El paciente ya tiene una admisión activa. Cancelala antes de generar una nueva.';

const buscarPaciente = async (req, res) => {
  try {
    const dni = String(req.body.dni || '').replace(/\./g, '').trim();
    const paciente = await Paciente.findOne({
      where: sqlWhere(fn('REPLACE', col('dni'), '.', ''), dni),
    });
    const tiposAdmision = await TipoAdmision.findAll();

    if (paciente) {
      if (paciente.estado !== true) {
        const mensaje = `El paciente existe pero está inactivo. No se puede generar una admisión.`;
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

      return res.render('admision/nueva', { mainClass: '', paciente, tiposAdmision });
    } else {
      const mensaje = `Paciente no encontrado. ¿Desea registrarlo?`;
      res.render('admision/nueva', { mainClass: '', mensaje, tiposAdmision, dni, ofrecerRegistro: true });
    }
  } catch (error) {
    console.error('Error al buscar paciente:', error);
    res.status(500).send('Error al buscar paciente');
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

    // El paciente no puede tener otra admisión en uso.
    const admisionEnUso = await admisionEnUsoDe(paciente.id_paciente);
    if (admisionEnUso) {
      return renderError(mensajeAdmisionEnUso(admisionEnUso), paciente, 400, true);
    }

    // La admisión se crea activa. Si la fecha es futura, se muestra como "Programada".
    await Admision.create({
      fecha_admision: fechaAdmision,
      estado: true,
      id_tipo_admision: tipo.id_tipo_admision,
      id_paciente: paciente.id_paciente,
    });

    res.redirect('/admision/listaAdmisiones?exito=1');
  } catch (error) {
    console.error('Error al crear la admisión:', error);
    res.status(500).send('Error al crear la admisión');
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
    res.status(500).send('Error al obtener admisiones');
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

    // No se puede cancelar una admisión con una internación activa.
    const internacionActiva = await Internacion.findOne({
      where: { id_admision: id, estado: true },
    });

    if (internacionActiva) {
      return res.redirect(`/admision/listaAdmisiones?error=${encodeURIComponent('No se puede cancelar una admisión con internación activa.')}`);
    }

    await admision.update({ estado: false });

    res.redirect('/admision/listaAdmisiones?exito=1');
  } catch (error) {
    console.error('Error al dar de baja la admisión:', error);
    res.status(500).send('Error al dar de baja la admisión');
  }
};

// Mostrar formulario de admisión NN
const mostrarFormularioNN = async (req, res) => {
  try {
    const tiposAdmision = await TipoAdmision.findAll();
    const mensajeExito = req.query.exito ? 'Admisión NN creada correctamente.' : null;

    res.render('admision/nn', { tiposAdmision, mensajeExito, error: null });
  } catch (error) {
    console.error('Error al cargar formulario NN:', error);
    res.status(500).send('Error al cargar formulario NN');
  }
};

//Admision para el paciente NN
const crearAdmisionNN = async (req, res) => {
  const tiposAdmision = await TipoAdmision.findAll();

  try {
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
      const pacienteNN = await Paciente.create({
        nombre: 'NN',
        apellido: 'NN',
        sexo,
        dni: 'NN-' + Date.now(), // único
        fecha_nacimiento: new Date(),
        direccion: 'Desconocida',
        telefono: '0000000000',
        pacientenn: true,
        estado: true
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
    res.status(500).send('Error al crear admisión NN');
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

    res.render('admision/nn-pendientes', { mainClass: '', pacientes });
  } catch (error) {
    console.error('Error al cargar los NN pendientes:', error);
    res.status(500).send('Error al cargar los pacientes NN pendientes');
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
