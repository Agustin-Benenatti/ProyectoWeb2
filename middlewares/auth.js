const jwt = require('jsonwebtoken');
const Usuario = require('../models/UsuarioModels');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-cambiar';

// Tiempo máximo de inactividad antes de cerrar la sesión.
const SESION_MINUTOS = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '10', 10);
const SESION_MS = SESION_MINUTOS * 60 * 1000;

// Opciones de la cookie de sesión (httpOnly).
const COOKIE_OPCIONES = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: SESION_MS,
};

// Rutas de inicio (dashboard) según el rol del usuario.
const dashboardPorRol = {
  admin: '/admin',
  medico: '/medico',
  enfermero: '/enfermero',
  recepcionista: '/recepcionista',
};

// Firma un JWT nuevo con el tiempo de inactividad configurado.
const firmarToken = (usuario) =>
  jwt.sign(
    { id_usuario: usuario.id_usuario, email: usuario.email, rol: usuario.rol },
    JWT_SECRET,
    { expiresIn: `${SESION_MINUTOS}m` }
  );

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

    // Sesión deslizante: cada actividad renueva el token y reinicia el contador.
    const tokenRenovado = firmarToken(usuario);
    res.cookie('token', tokenRenovado, COOKIE_OPCIONES);

    req.usuario = usuario;
    res.locals.usuario = usuario;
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
};
