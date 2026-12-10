const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');

const obtenerAntecedentesPaciente = async (idPaciente) => {
  if (!idPaciente) {
    return { antecedentes: [], medicamentos: [], familiares: [] };
  }

  const [antecedentes, medicamentos, familiares] = await Promise.all([
    Antecedente.findAll({
      where: { id_paciente: idPaciente, estado: true },
      order: [['fecha', 'DESC'], ['id_antecedente', 'DESC']],
    }),
    MedicamentoPaciente.findAll({
      where: { id_paciente: idPaciente, estado: true },
      order: [['id_medicamento_paciente', 'DESC']],
    }),
    AntecedenteFamiliar.findAll({
      where: { id_paciente: idPaciente, estado: true },
      order: [['id_antecedente_familiar', 'DESC']],
    }),
  ]);

  return { antecedentes, medicamentos, familiares };
};

module.exports = { obtenerAntecedentesPaciente };
