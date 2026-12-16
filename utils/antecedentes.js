const Antecedente = require('../models/AntecedenteModels');
const MedicamentoPaciente = require('../models/MedicamentoPacienteModels');
const AntecedenteFamiliar = require('../models/AntecedenteFamiliarModels');
const Medicamento = require('../models/MedicamentoModels');
const Parentesco = require('../models/ParentescoModels');
const Diagnostico = require('../models/DiagnosticoModels');

// 3FN: los textos (medicamento, parentesco, enfermedad/descripción) viven en
// catálogos; se incluyen acá para que los getters virtuales de los modelos
// expongan `nombre`, `familiar`, `enfermedad` y `descripcion` a las vistas.
const obtenerAntecedentesPaciente = async (idPaciente) => {
  if (!idPaciente) {
    return { antecedentes: [], medicamentos: [], familiares: [] };
  }

  const [antecedentes, medicamentos, familiares] = await Promise.all([
    Antecedente.findAll({
      where: { id_paciente: idPaciente, estado: true },
      include: [{ model: Diagnostico, as: 'Diagnostico' }],
      order: [['fecha', 'DESC'], ['id_antecedente', 'DESC']],
    }),
    MedicamentoPaciente.findAll({
      where: { id_paciente: idPaciente, estado: true },
      include: [{ model: Medicamento, as: 'Medicamento' }],
      order: [['id_medicamento_paciente', 'DESC']],
    }),
    AntecedenteFamiliar.findAll({
      where: { id_paciente: idPaciente, estado: true },
      include: [
        { model: Parentesco, as: 'Parentesco' },
        { model: Diagnostico, as: 'Diagnostico' },
      ],
      order: [['id_antecedente_familiar', 'DESC']],
    }),
  ]);

  return { antecedentes, medicamentos, familiares };
};

// Busca un valor en un catálogo y lo crea si no existe: una sola fuente de
// verdad (si dos usuarios cargan "Aspirina" y "aspirina", queda un registro,
// porque la comparación de MySQL es sin distinguir mayúsculas).
const buscarOCrearCatalogo = async (Modelo, campo, valor, transaction = null) => {
  const texto = String(valor || '').trim();
  if (!texto) return null;

  const existente = await Modelo.findOne({ where: { [campo]: texto }, transaction });
  if (existente) return existente;

  try {
    return await Modelo.create({ [campo]: texto }, { transaction });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return await Modelo.findOne({ where: { [campo]: texto }, transaction });
    }
    throw error;
  }
};

const catalogoMedicamento = (nombre, transaction = null) =>
  buscarOCrearCatalogo(Medicamento, 'nombre', nombre, transaction);
const catalogoParentesco = (nombre, transaction = null) =>
  buscarOCrearCatalogo(Parentesco, 'nombre', nombre, transaction);
const catalogoDiagnostico = (descripcion, transaction = null) =>
  buscarOCrearCatalogo(Diagnostico, 'descripcion', descripcion, transaction);

module.exports = {
  obtenerAntecedentesPaciente,
  buscarOCrearCatalogo,
  catalogoMedicamento,
  catalogoParentesco,
  catalogoDiagnostico,
};
