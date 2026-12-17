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
      if (usuario && usuario.estado && payload.sv === usuario.session_version) {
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

    if (!usuario) {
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

    // Credenciales correctas pero cuenta dada de baja: se avisa con claridad.
    // El estado solo se revela si la contraseña era válida; para cualquier
    // otro caso el mensaje sigue siendo genérico.
    if (!usuario.estado) {
      return res.status(403).render('auth/login', {
        error: 'Tu cuenta fue dada de baja. Comunicáte con el administrador para reactivarla.',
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

    // Política de contraseña: mínimo 8 caracteres, con al menos una letra y un número.
    const passwordCumplePolitica = (clave) =>
      typeof clave === 'string' && clave.length >= 8 && /[A-Za-z]/.test(clave) && /\d/.test(clave);

    if (!passwordCumplePolitica(nueva)) {
      return renderError('La nueva contraseña debe tener al menos 8 caracteres, con al menos una letra y un número.');
    }

    if (nueva !== confirmar) {
      return renderError('Las contraseñas nuevas no coinciden.');
    }

    if (await bcrypt.compare(nueva, usuario.password)) {
      return renderError('La nueva contraseña debe ser distinta a la actual.');
    }

    const hash = await bcrypt.hash(nueva, 10);

    // Se incrementa la versión de sesión (también en el cambio obligatorio del
    // primer ingreso) para que todos los tokens emitidos queden invalidados.
    usuario.password = hash;
    usuario.debe_cambiar_password = false;
    usuario.session_version += 1;
    await usuario.save();

    // La sesión actual sigue viva: se emite una cookie nueva con la versión de
    // sesión actualizada.
    res.cookie('token', firmarToken(usuario), COOKIE_OPCIONES);

    return res.redirect(dashboardPorRol[usuario.rol] || '/login');
  } catch (error) {
    console.error('Error al cambiar la contraseña:', error);
    return renderError('Ocurrió un error al cambiar la contraseña.', 500);
  }
};

const logout = async (req, res) => {
  // Se incrementa la versión de sesión antes de limpiar la cookie para que
  // cualquier token robado o viejo quede invalidado.
  try {
    let idUsuario = req.usuario ? req.usuario.id_usuario : null;

    if (!idUsuario && req.cookies && req.cookies.token) {
      const payload = jwt.verify(req.cookies.token, JWT_SECRET);
      idUsuario = payload.id_usuario;
    }

    if (idUsuario) {
      await Usuario.increment('session_version', {
        by: 1,
        where: { id_usuario: idUsuario },
      });
    }
  } catch (error) {
    // El token puede estar vencido o ser inválido: igual se cierra la sesión.
    console.error('Error al invalidar la sesión:', error);
  }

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
