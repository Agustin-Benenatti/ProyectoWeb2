const jwt = require('jsonwebtoken');
const Usuario = require('../models/UsuarioModels');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET no está definido. Configuralo en el archivo .env.');
}

// Tiempo máximo de inactividad antes de cerrar la sesión.
const SESION_MINUTOS = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '10', 10);
const SESION_MS = SESION_MINUTOS * 60 * 1000;

// Opciones de la cookie de sesión (httpOnly).
const COOKIE_OPCIONES = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: SESION_MS,
};

// Límite simple de intentos de login (en memoria).
const LOGIN_MAX_INTENTOS = 10;
const LOGIN_VENTANA_MS = 15 * 60 * 1000;
const intentosLogin = new Map();

const limitarLogin = (req, res, next) => {
  const clave = req.ip || (req.connection && req.connection.remoteAddress) || 'anonimo';
  const ahora = Date.now();
  const registro = intentosLogin.get(clave) || { count: 0, inicio: ahora };

  if (ahora - registro.inicio > LOGIN_VENTANA_MS) {
    registro.count = 0;
    registro.inicio = ahora;
  }

  if (registro.count >= LOGIN_MAX_INTENTOS) {
    const mensaje = 'Demasiados intentos. Esperá unos minutos antes de volver a intentar.';

    // El mismo limitador protege el cambio de contraseña: se responde acorde a la ruta.
    if (req.path === '/cambiar-password') {
      return res.status(429).render('auth/cambiar-password', {
        mainClass: '',
        obligatorio: req.usuario ? req.usuario.debe_cambiar_password : false,
        error: mensaje,
      });
    }

    return res.status(429).render('auth/login', {
      error: 'Demasiados intentos de inicio de sesión. Esperá unos minutos.',
      email: '',
      mostrarDemo: process.env.NODE_ENV !== 'production',
    });
  }

  registro.count += 1;
  intentosLogin.set(clave, registro);
  next();
};

const limpiarIntentos = (ip) => {
  if (ip) intentosLogin.delete(ip);
};

// Rutas de inicio (dashboard) según el rol del usuario.
const dashboardPorRol = {
  admin: '/admin',
  medico: '/medico',
  enfermero: '/enfermero',
  recepcionista: '/recepcionista',
};

// Firma un JWT nuevo con el tiempo de inactividad configurado.
// Incluye la versión de sesión (sv) para poder revocar tokens viejos.
const firmarToken = (usuario) =>
  jwt.sign(
    {
      id_usuario: usuario.id_usuario,
      email: usuario.email,
      rol: usuario.rol,
      sv: usuario.session_version,
    },
    JWT_SECRET,
    { expiresIn: `${SESION_MINUTOS}m` }
  );

// Vista segura del usuario para las plantillas: nunca expone el hash de la contraseña.
const usuarioParaVistas = (usuario) => ({
  id_usuario: usuario.id_usuario,
  email: usuario.email,
  rol: usuario.rol,
  id_medico: usuario.id_medico,
  id_enfermero: usuario.id_enfermero,
  id_recepcionista: usuario.id_recepcionista,
  debe_cambiar_password: usuario.debe_cambiar_password,
  estado: usuario.estado,
});

// Verifica el JWT (cookie httpOnly o header Authorization: Bearer).
const autenticado = async (req, res, next) => {
  try {
    let token = req.cookies ? req.cookies.token : null;

    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7);
    }

    if (!token) {
      return res.redirect('/login');
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const usuario = await Usuario.findByPk(payload.id_usuario);

    if (!usuario || !usuario.estado) {
      res.clearCookie('token');
      return res.redirect('/login');
    }

    // Token revocado: la versión de sesión del token no coincide con la actual
    // (se incrementa al cerrar sesión o cambiar la contraseña).
    if (payload.sv !== usuario.session_version) {
      res.clearCookie('token');
      return res.redirect('/login');
    }

    // Sesión deslizante: cada actividad renueva el token y reinicia el contador.
    const tokenRenovado = firmarToken(usuario);
    res.cookie('token', tokenRenovado, COOKIE_OPCIONES);

    req.usuario = usuario;
    res.locals.usuario = usuarioParaVistas(usuario);
    res.locals.dashboardPorRol = dashboardPorRol;

    // Si debe cambiar la contraseña, solo puede acceder a esa pantalla.
    if (usuario.debe_cambiar_password && req.path !== '/cambiar-password') {
      return res.redirect('/cambiar-password');
    }

    next();
  } catch (error) {
    res.clearCookie('token');
    return res.redirect('/login');
  }
};

// Restringe el acceso según el rol. Debe usarse después de "autenticado".
const soloRol = (...roles) => (req, res, next) => {
  if (!req.usuario) return res.redirect('/login');
  if (!roles.includes(req.usuario.rol)) {
    return res.status(403).render('errores/403', { mainClass: '' });
  }
  next();
};

// Redirige al dashboard correspondiente.
const redirigirPorRol = (req, res) => {
  res.redirect(dashboardPorRol[req.usuario.rol] || '/login');
};

module.exports = {
  JWT_SECRET,
  SESION_MINUTOS,
  COOKIE_OPCIONES,
  dashboardPorRol,
  firmarToken,
  autenticado,
  soloRol,
  redirigirPorRol,
  limitarLogin,
  limpiarIntentos,
};
