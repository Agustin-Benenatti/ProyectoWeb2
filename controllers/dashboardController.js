const Paciente = require('../models/PacienteModels');
const Admision = require('../models/AdmisionModels');
const TipoAdmision = require('../models/TipoAdmisionModels');
const Internacion = require('../models/InternacionModels');
const Cama = require('../models/CamaModels');
const Recepcionista = require('../models/RecepcionistaModels');

const dashboardAdmin = async (req, res) => {
  try {
    const [pacientes, admisiones, internaciones, camasLibres] = await Promise.all([
      Paciente.count({ where: { estado: true, pacientenn: false } }),
      Admision.count({ where: { estado: true } }),
      Internacion.count({ where: { estado: true } }),
      Cama.count({ where: { estado: true, higiene: true } }),
    ]);

    res.render('dashboards/admin', {
      mainClass: '',
      stats: { pacientes, admisiones, internaciones, camasLibres },
    });
  } catch (error) {
    console.error('Error al cargar el dashboard de admin:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el dashboard' });
  }
};

const dashboardRecepcionista = async (req, res) => {
  try {
    const [pacientes, admisionesActivas, nnPendientes, nnLista, ultimasAdmisiones] =
      await Promise.all([
        Paciente.count({ where: { estado: true, pacientenn: false } }),
        Admision.count({ where: { estado: true } }),
        Paciente.count({ where: { pacientenn: true, estado: true } }),
        Paciente.findAll({
          where: { pacientenn: true, estado: true },
          include: [
            {
              model: Admision,
              required: false,
              include: [{ model: TipoAdmision, attributes: ['nombre'] }],
            },
          ],
          order: [['id_paciente', 'DESC']],
          limit: 5,
        }),
        Admision.findAll({
          where: { estado: true },
          include: [
            { model: Paciente, attributes: ['nombre', 'apellido', 'dni'] },
            { model: TipoAdmision, attributes: ['nombre'] },
          ],
          order: [['fecha_admision', 'DESC'], ['id_admision', 'DESC']],
          limit: 5,
        }),
      ]);

    // Nombre del recepcionista logueado.
    let nombre = req.usuario.email;
    if (req.usuario.id_recepcionista) {
      const recepcionista = await Recepcionista.findByPk(req.usuario.id_recepcionista);
      if (recepcionista) nombre = `${recepcionista.nombre} ${recepcionista.apellido}`;
    }

    const hora = new Date().getHours();
    const saludo = hora < 12 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches';
    const fecha = new Date().toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const nnPendientesLista = nnLista.map((paciente) => {
      const admisiones = paciente.Admisions || [];
      const ultima = admisiones.length > 0 ? admisiones[admisiones.length - 1] : null;
      return {
        id: paciente.id_paciente,
        dni: paciente.dni,
        admisiones: admisiones.length,
        ultimaAdmision: ultima ? ultima.fecha_admision : null,
      };
    });

    res.render('dashboards/recepcionista', {
      mainClass: '',
      stats: { pacientes, admisionesActivas, nnPendientes },
      nnPendientesLista,
      ultimasAdmisiones,
      saludo,
      fecha,
      nombre,
    });
  } catch (error) {
    console.error('Error al cargar el dashboard de recepción:', error);
    res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al cargar el dashboard' });
  }
};

module.exports = {
  dashboardAdmin,
  dashboardRecepcionista,
};
