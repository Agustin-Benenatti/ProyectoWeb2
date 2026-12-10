const PacienteAlergia = require('../models/PacienteAlergiaModels');
const Alergia = require('../models/AlergiaModels');

// Devuelve las alergias activas de un paciente con el nombre del catálogo.
const obtenerAlergiasPaciente = async (idPaciente) => {
  if (!idPaciente) return [];

  const registros = await PacienteAlergia.findAll({
    where: { id_paciente: idPaciente, estado: true },
    include: [{ model: Alergia, as: 'Alergia' }],
    order: [[{ model: Alergia }, 'nombre', 'ASC']],
  });

  return registros.map((registro) => ({
    id_alergia: registro.id_alergia,
    nombre: registro.Alergia ? registro.Alergia.nombre : '',
    tipo: registro.Alergia ? registro.Alergia.tipo : '',
    gravedad: registro.gravedad,
    observaciones: registro.observaciones,
  }));
};

module.exports = { obtenerAlergiasPaciente };
