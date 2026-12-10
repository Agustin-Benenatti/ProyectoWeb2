const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/UsuarioModels');
const { JWT_SECRET, dashboardPorRol, firmarToken, COOKIE_OPCIONES, limpiarIntentos } = require('../middlewares/auth');

const mostrarLogin = async (req, res) => {
  // Si ya tiene una sesión válida, lo mando a su dashboard o a cambiar la contraseña.
  try {
    const token = req.cookies ? req.cookies.token : null;
    if (token) {
      const payload = jwt.verify(token, JWT_SECRET);
      const usuario = await Usuario.findByPk(payload.id_usuario);
      if (usuario && usuario.estado) {
        if (usuario.debe_cambiar_password) return res.redirect('/cambiar-password');
        if (dashboardPorRol[usuario.rol]) return res.redirect(dashboardPorRol[usuario.rol]);
      }
    }
  } catch (error) {
    res.clearCookie('token');
  }

  res.render('auth/login', {
    error: null,
    email: '',
    mostrarDemo: process.env.NODE_ENV !== 'production',
  });
};

const login = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const mostrarDemo = process.env.NODE_ENV !== 'production';

  try {
    if (!email || !password) {
      return res.status(400).render('auth/login', {
        error: 'Ingresá tu email y contraseña.',
        email,
        mostrarDemo,
      });
    }

    const usuario = await Usuario.findOne({ where: { email } });

    if (!usuario || !usuario.estado) {
      return res.status(401).render('auth/login', {
        error: 'Email o contraseña incorrectos.',
        email,
        mostrarDemo,
      });
    }

    const passwordValida = await bcrypt.compare(password, usuario.password);
    if (!passwordValida) {
      return res.status(401).render('auth/login', {
        error: 'Email o contraseña incorrectos.',
        email,
        mostrarDemo,
      });
    }

    const token = firmarToken(usuario);

    res.cookie('token', token, COOKIE_OPCIONES);
    limpiarIntentos(req.ip || (req.connection && req.connection.remoteAddress));

    // Primer ingreso: obligamos a cambiar la contraseña.
    if (usuario.debe_cambiar_password) {
      return res.redirect('/cambiar-password');
    }

    return res.redirect(dashboardPorRol[usuario.rol] || '/login');
  } catch (error) {
    console.error('Error en el login:', error);
    return res.status(500).render('auth/login', {
      error: 'Ocurrió un error al iniciar sesión.',
      email,
      mostrarDemo,
    });
  }
};

const mostrarCambiarPassword = (req, res) => {
  res.render('auth/cambiar-password', {
    mainClass: '',
    obligatorio: req.usuario.debe_cambiar_password,
    error: null,
  });
};

const cambiarPassword = async (req, res) => {
  const { actual, nueva, confirmar } = req.body;

  const renderError = (mensaje, status = 400) =>
    res.status(status).render('auth/cambiar-password', {
      mainClass: '',
      obligatorio: req.usuario.debe_cambiar_password,
      error: mensaje,
    });

  try {
    const usuario = await Usuario.findByPk(req.usuario.id_usuario);
    if (!usuario) return res.redirect('/login');

    const actualValida = await bcrypt.compare(actual || '', usuario.password);
    if (!actualValida) {
      return renderError('La contraseña actual es incorrecta.');
    }

    if (!nueva || nueva.length < 6) {
      return renderError('La nueva contraseña debe tener al menos 6 caracteres.');
    }

    if (nueva !== confirmar) {
      return renderError('Las contraseñas nuevas no coinciden.');
    }

    if (await bcrypt.compare(nueva, usuario.password)) {
      return renderError('La nueva contraseña debe ser distinta a la actual.');
    }

    const hash = await bcrypt.hash(nueva, 10);
    await usuario.update({ password: hash, debe_cambiar_password: false });

    return res.redirect(dashboardPorRol[usuario.rol] || '/login');
  } catch (error) {
    console.error('Error al cambiar la contraseña:', error);
    return renderError('Ocurrió un error al cambiar la contraseña.', 500);
  }
};

const logout = (req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
};

module.exports = {
  mostrarLogin,
  login,
  logout,
  mostrarCambiarPassword,
  cambiarPassword,
};
