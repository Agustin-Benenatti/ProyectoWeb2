const { validationResult } = require('express-validator');

const ObraSocial = require('../models/ObraSocialModels');
const TipoAdmision = require('../models/TipoAdmisionModels');

const validarResultados = (vista) => {
  return async (req, res, next) => {
    try {
      const errores = validationResult(req);

      if (!errores.isEmpty()) {
        const [obrasSociales, tiposAdmision] = await Promise.all([
          ObraSocial.findAll(),
          TipoAdmision.findAll(),
        ]);

        return res.status(400).render(vista, {
          errores: errores.array(),
          paciente: { ...req.body, id_paciente: req.params.id || req.body.id_paciente },
          valores: req.body,
          dni: req.body.dni,
          obrasSociales,
          tiposAdmision,
          mainClass: '',
        });
      }

      next();
    } catch (error) {
      // Nunca dejar la respuesta colgada: se deriva al manejador de errores.
      next(error);
    }
  };
};

module.exports = validarResultados;
