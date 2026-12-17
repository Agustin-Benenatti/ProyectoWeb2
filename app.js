const express = require('express');
const pug = require('pug');
const app = express();

// Utilidades de formato disponibles en todas las vistas.
// Las horas se muestran en formato de 12 horas con AM/PM.
app.locals.fmtFechaHora = (valor) => {
  if (!valor) return '—';
  const f = new Date(valor);
  if (Number.isNaN(f.getTime())) return '—';
  let hora = f.getHours();
  const sufijo = hora >= 12 ? 'PM' : 'AM';
  hora = hora % 12 || 12;
  return `${f.toLocaleDateString('es-AR')} ${hora}:${String(f.getMinutes()).padStart(2, '0')} ${sufijo}`;
};

// Nombre para mostrar del usuario que firma un alta: "Dr. Pérez, Juan" para
// médicos, "Lic. …" para enfermeros y "Administrador (email)" para el resto.
app.locals.nombreProfesional = (usuario) => {
  if (!usuario) return '—';
  if (usuario.Medico) return `Dr. ${usuario.Medico.apellido}, ${usuario.Medico.nombre}`;
  if (usuario.Enfermero) return `Enfermero/a ${usuario.Enfermero.apellido}, ${usuario.Enfermero.nombre}`;
  if (usuario.Recepcionista) return `Recepcionista ${usuario.Recepcionista.apellido}, ${usuario.Recepcionista.nombre}`;
  return `Administrador (${usuario.email})`;
};
const sequelize = require('./config/db');
const methodOverride = require('method-override');
const cookieParser = require('cookie-parser');

const pacienteRoutes = require('./route/pacienteRoutes');
const admisionRoutes = require('./route/admisionRoutes');
const habitacionRoutes = require('./route/habitacionRoutes');
const internacionRoutes = require('./route/internacionRoutes');
const enfermeriaRoutes = require('./route/enfermeriaRoutes');
const medicoRoutes = require('./route/medicoRoutes');
const adminPersonalRoutes = require('./route/adminPersonalRoutes');
const historialRoutes = require('./route/historialRoutes');
const fichaRoutes = require('./route/fichaRoutes');

const authController = require('./controllers/authController');
const dashboardController = require('./controllers/dashboardController');
const medicoController = require('./controllers/medicoController');
const enfermeriaController = require('./controllers/enfermeriaController');
const { autenticado, soloRol, redirigirPorRol, limitarLogin } = require('./middlewares/auth');

require('./config/asociaciones');

app.set('view engine','pug');
app.set('views','./views');

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

//Middleware para soportar PUT y DELETE en formularios
app.use(methodOverride((req, res) => {
  const method = req.body && req.body._method;
  const allowed = ['PATCH', 'PUT'];
  if (method && allowed.includes(method.toUpperCase())) {
    return method;
  }}))

// ---------------------------------------------------------------------------
// Rutas públicas (login)
// ---------------------------------------------------------------------------
app.get('/login', authController.mostrarLogin);
app.post('/login', limitarLogin, authController.login);
app.post('/logout', authController.logout);

// ---------------------------------------------------------------------------
// A partir de acá todas las rutas requieren sesión (JWT en cookie)
// ---------------------------------------------------------------------------
app.use(autenticado);

// Cambio de contraseña (obligatorio en el primer ingreso)
app.get('/cambiar-password', authController.mostrarCambiarPassword);
app.post('/cambiar-password', limitarLogin, authController.cambiarPassword);

// Inicio: redirige al dashboard del rol logueado
app.get('/', redirigirPorRol);

// Dashboards por rol
app.get('/admin', soloRol('admin'), dashboardController.dashboardAdmin);
app.get('/medico', soloRol('medico', 'admin'), medicoController.mostrarPanelMedico);
app.get('/enfermero', soloRol('enfermero', 'admin'), enfermeriaController.mostrarPanelEnfermeria);
app.get('/recepcionista', soloRol('recepcionista', 'admin'), dashboardController.dashboardRecepcionista);
app.use('/admin/personal', soloRol('admin'), adminPersonalRoutes);

// Módulos protegidos por rol
app.use('/pacientes', soloRol('admin', 'recepcionista'), pacienteRoutes);
app.use('/historial', historialRoutes);
app.use('/ficha', soloRol('admin', 'recepcionista', 'enfermero'), fichaRoutes);
app.use('/admision', soloRol('admin', 'recepcionista'), admisionRoutes);
app.use('/personal-medico', soloRol('admin', 'medico'), medicoRoutes);
app.use('/personal-enfermeria', soloRol('admin', 'enfermero'), enfermeriaRoutes);
app.use('/internacion', soloRol('admin', 'medico', 'enfermero'), internacionRoutes);
app.use('/habitacion', soloRol('admin', 'medico', 'enfermero', 'recepcionista'), habitacionRoutes);
app.use('/enfermeria', soloRol('admin', 'enfermero'), enfermeriaRoutes);

app.use((req, res) => {
  res.status(404).render('errores/404');
});

// ---------------------------------------------------------------------------
// Manejador de errores: nunca se expone el detalle del error al navegador.
// ---------------------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err);

  if (res.headersSent) {
    return next(err);
  }

  try {
    return res.status(500).render('errores/500', { mainClass: '' });
  } catch (errorRender) {
    console.error('Error al renderizar la página de error:', errorRender);
    return res.status(500).send('Ocurrió un error interno. Intentá nuevamente en unos minutos.');
  }
});


const PORT = process.env.PORT || 3000;

// Al arrancar se crea lo que falte del esquema y se aplican las migraciones de
// integridad (idempotentes). Así el sistema no queda a medio funcionar si la
// base es nueva o viene de una versión anterior.
(async () => {
  try {
    const aplicarIntegridad = require('./config/dbConstraints');
    await sequelize.sync({ force: false });
    await aplicarIntegridad();
  } catch (error) {
    console.error('Error al preparar la base de datos:', error);
  }

  // Arranque limpio: el SQL del esquema y las migraciones no se imprimen.
  // Una vez que el servidor está arriba, cada consulta de las acciones que se
  // hagan en el sistema se muestra en la consola (como siempre).
  sequelize.options.logging = console.log;

  app.listen(PORT, () => {
    console.log(`Servidor iniciado en el puerto ${PORT}`);
  });
})();
