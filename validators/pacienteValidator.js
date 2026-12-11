const { body } = require('express-validator');

// Valores permitidos para el sexo del paciente.
const SEXOS_VALIDOS = ['Masculino', 'Femenino'];

// Longitud máxima de los campos de texto (las columnas son VARCHAR(255)).
const MAX_TEXTO = 255;

// Normaliza el DNI quitando puntos y espacios.
const normalizarDni = (valor) => String(valor || '').replace(/\./g, '').trim();

// Convierte un número del formulario (acepta coma decimal).
const parsearNumero = (valor) => parseFloat(String(valor).replace(',', '.'));

const pacienteValidation = () => {
  return [
    body('nombre')
      .trim()
      .isLength({ min: 2, max: MAX_TEXTO })
      .withMessage(`El nombre debe tener entre 2 y ${MAX_TEXTO} caracteres`)
      .matches(/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/)
      .withMessage('El nombre solo puede contener letras y espacios'),
    body('apellido')
      .trim()
      .isLength({ min: 2, max: MAX_TEXTO })
      .withMessage(`El apellido debe tener entre 2 y ${MAX_TEXTO} caracteres`)
      .matches(/^[A-Za-zÁÉÍÓÚÑáéíóúñ\s]+$/)
      .withMessage('El apellido solo puede contener letras y espacios'),
    body('dni')
      .customSanitizer(normalizarDni)
      .matches(/^\d{7,10}$/)
      .withMessage('El DNI debe tener entre 7 y 10 dígitos (los puntos se ignoran)'),
    body('sexo')
      .trim()
      .isIn(SEXOS_VALIDOS)
      .withMessage('Seleccioná un sexo válido (Masculino o Femenino)'),
    body('fecha_nacimiento')
      .trim()
      .isDate()
      .withMessage('La fecha de nacimiento es inválida')
      .custom(value => {
        // Fecha local: new Date('AAAA-MM-DD') corre un día por la zona horaria.
        const partes = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const fecha = partes ? new Date(+partes[1], +partes[2] - 1, +partes[3]) : new Date(value);
        const hoy = new Date();
        if (fecha > hoy) {
          throw new Error('La fecha de nacimiento no puede ser posterior a hoy');
        }
        if (fecha < new Date(1900, 0, 1)) {
          throw new Error('La fecha de nacimiento no puede ser anterior a 1900');
        }
        return true;
      }),
    body('direccion')
      .trim()
      .isLength({ min: 1, max: MAX_TEXTO })
      .withMessage(`La dirección es obligatoria y no puede superar los ${MAX_TEXTO} caracteres`),
    body('telefono')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: MAX_TEXTO })
      .withMessage(`El teléfono no puede superar los ${MAX_TEXTO} caracteres`)
      .matches(/^\d[\d\s-]{5,14}$/)
      .withMessage('El teléfono debe tener entre 6 y 15 caracteres y solo puede contener números, espacios o guiones'),
    body('peso')
      .optional({ values: 'falsy' })
      .trim()
      .custom(value => {
        const peso = parsearNumero(value);
        if (Number.isNaN(peso)) {
          throw new Error('El peso debe ser un número');
        }
        if (peso < 0.5 || peso > 500) {
          throw new Error('El peso debe estar entre 0,5 y 500 kg');
        }
        return true;
      }),
    body('altura')
      .optional({ values: 'falsy' })
      .trim()
      .custom(value => {
        const altura = parsearNumero(value);
        if (Number.isNaN(altura)) {
          throw new Error('La altura debe ser un número');
        }
        if (altura < 0.3 || altura > 2.5) {
          throw new Error('La altura debe estar entre 0,3 y 2,5 metros');
        }
        return true;
      }),
  ];
};

const validarDniBusqueda = [
  body('dni')
    .trim()
    .customSanitizer(value => String(value || '').replace(/\./g, '')) 
    .isLength({ min: 7, max: 10 })
    .withMessage('El DNI debe tener entre 7 y 10 dígitos')
    .isNumeric()
    .withMessage('El DNI solo puede contener números'),
];



module.exports = {
  pacienteValidation,
  validarDniBusqueda,
};
