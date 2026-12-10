const sequelize = require('../config/db');

// Historial de camas: registro de auditoría de por dónde pasó el paciente.
// No reemplaza a asignacion_cama (que guarda la cama actual de la internación).

// Abre una estadía nueva para la internación en la cama indicada.
const registrarEstadia = async (idInternacion, idCama, motivo, transaction = null) => {
  await sequelize.query(
    `INSERT INTO asignacion_cama_historial (id_internacion, id_cama, fecha_desde, motivo)
     VALUES (?, ?, NOW(), ?)`,
    { replacements: [idInternacion, idCama, motivo], transaction }
  );
};

// Cierra la estadía abierta de la internación (alta, cancelación o traslado).
const cerrarEstadia = async (idInternacion, transaction = null) => {
  await sequelize.query(
    `UPDATE asignacion_cama_historial
        SET fecha_hasta = NOW()
      WHERE id_internacion = ? AND fecha_hasta IS NULL`,
    { replacements: [idInternacion], transaction }
  );
};

module.exports = { registrarEstadia, cerrarEstadia };
