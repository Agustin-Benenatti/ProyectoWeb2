// MODELOS
const Medico = require('../models/MedicoModels');
const Especializacion = require('../models/EspecializacionModels');
const ParteMedico = require('../models/ParteMedicoModels');
const Diagnostico = require('../models/DiagnosticoModels');
const Tratamiento = require('../models/TratamientoModels');
const Internacion = require('../models/InternacionModels');
const MotivoInternacion = require('../models/MotivoInternacionModels');
const Habitacion = require('../models/HabitacionModels');
const Ala = require('../models/AlaModels');
const Cama = require('../models/CamaModels');
const Paciente = require('../models/PacienteModels');
const ObraSocial = require('../models/ObraSocialModels');
const ContactoEmergencia = require('../models/ContactoEmergenciaModels');
const Admision = require('../models/AdmisionModels');
const TipoAdmision = require('../models/TipoAdmisionModels');
const Enfermero = require('../models/EnfermeroModels');
const EvaluacionEnfermeria = require('../models/EvaluacionEnfermeriaModels');
const CuidadosPaciente = require('../models/CuidadosPacienteModels');
const AsignacionCama = require("../models/AsignacionCamaModels");
const Recepcionista = require("../models/RecepcionistaModels");
const Usuario = require("../models/UsuarioModels");
const IndicacionEnfermeria = require("../models/IndicacionEnfermeriaModels");
const Alergia = require("../models/AlergiaModels");
const PacienteAlergia = require("../models/PacienteAlergiaModels");
const TipoEstudio = require("../models/TipoEstudioModels");
const Estudio = require("../models/EstudioModels");
const Antecedente = require("../models/AntecedenteModels");
const MedicamentoPaciente = require("../models/MedicamentoPacienteModels");
const AntecedenteFamiliar = require("../models/AntecedenteFamiliarModels");
const Medicamento = require("../models/MedicamentoModels");
const Parentesco = require("../models/ParentescoModels");

// Asociación MEDICO
Medico.belongsTo(Especializacion, { foreignKey: 'id_especializacion' });
Especializacion.hasMany(Medico, { foreignKey: 'id_especializacion' });

Medico.hasMany(ParteMedico, { foreignKey: 'id_medico' });
ParteMedico.belongsTo(Medico, { foreignKey: 'id_medico' });

// Asociación PARTE MEDICO
ParteMedico.belongsTo(Diagnostico, { foreignKey: 'id_diagnostico' });
Diagnostico.hasMany(ParteMedico, { foreignKey: 'id_diagnostico' });

ParteMedico.belongsTo(Tratamiento, { foreignKey: 'id_tratamiento' });
Tratamiento.hasMany(ParteMedico, { foreignKey: 'id_tratamiento' });

ParteMedico.belongsTo(Internacion, { foreignKey: 'id_internacion' });
Internacion.hasMany(ParteMedico, { foreignKey: 'id_internacion' });

// Asociación PACIENTE
Paciente.belongsTo(ObraSocial, { foreignKey: 'id_obra_social' });
ObraSocial.hasMany(Paciente, { foreignKey: 'id_obra_social' });

Paciente.hasMany(ContactoEmergencia, { foreignKey: 'id_paciente' });
ContactoEmergencia.belongsTo(Paciente, { foreignKey: 'id_paciente' });

// 3FN: la relación del contacto se referencia desde el catálogo `parentesco`.
ContactoEmergencia.belongsTo(Parentesco, { foreignKey: 'id_parentesco', as: 'Parentesco' });
Parentesco.hasMany(ContactoEmergencia, { foreignKey: 'id_parentesco', as: 'ContactosEmergencia' });

Paciente.hasMany(Admision, { foreignKey: 'id_paciente' });
Admision.belongsTo(Paciente, { foreignKey: 'id_paciente' });

// Asociación ADMISION
Admision.belongsTo(TipoAdmision, { foreignKey: 'id_tipo_admision' });
TipoAdmision.hasMany(Admision, { foreignKey: 'id_tipo_admision' });

Admision.hasOne(Internacion, { foreignKey: 'id_admision' });
Internacion.belongsTo(Admision, { foreignKey: 'id_admision' });

// Asociación INTERNACION
// La habitación de una internación se deriva de la cama asignada
// (asignacion_cama -> cama -> habitacion): no se guarda duplicada (3FN).

Internacion.belongsTo(MotivoInternacion, { foreignKey: 'id_motivo_internacion' });
MotivoInternacion.hasMany(Internacion, { foreignKey: 'id_motivo_internacion' });

// Quién dio el alta médica (usuario: médico o administrador).
Internacion.belongsTo(Usuario, { foreignKey: 'id_usuario_alta', as: 'UsuarioAlta' });
Usuario.hasMany(Internacion, { foreignKey: 'id_usuario_alta', as: 'Altas' });

// Asociación HABITACION
Habitacion.belongsTo(Ala, { foreignKey: 'id_ala', as: "Ala"});
Ala.hasMany(Habitacion, { foreignKey: 'id_ala', as:"Habitaciones" });

Habitacion.hasMany(Cama, { foreignKey: 'id_habitacion' ,as: "Camas" });
Cama.belongsTo(Habitacion, { foreignKey: 'id_habitacion', as: "Habitacion" });

// Asociacion AsignacionCama
AsignacionCama.belongsTo(Internacion, { foreignKey: "id_internacion" });
Internacion.hasMany(AsignacionCama, { foreignKey: "id_internacion" });

AsignacionCama.belongsTo(Cama, { foreignKey: "id_cama" });
Cama.hasMany(AsignacionCama, { foreignKey: "id_cama" });

// Asociación ENFERMERIA
Internacion.hasMany(EvaluacionEnfermeria, { foreignKey: 'id_internacion' });
EvaluacionEnfermeria.belongsTo(Internacion, { foreignKey: 'id_internacion' });

EvaluacionEnfermeria.belongsTo(Enfermero, { foreignKey: 'id_enfermero' });
Enfermero.hasMany(EvaluacionEnfermeria, { foreignKey: 'id_enfermero' });

EvaluacionEnfermeria.belongsTo(CuidadosPaciente, { foreignKey: 'id_cuidado_paciente', as: 'Cuidado' });
CuidadosPaciente.hasMany(EvaluacionEnfermeria, { foreignKey: 'id_cuidado_paciente', as: 'Evaluaciones' });

// Asociación USUARIO (sesiones)
Usuario.belongsTo(Medico, { foreignKey: 'id_medico' });
Medico.hasOne(Usuario, { foreignKey: 'id_medico' });

Usuario.belongsTo(Enfermero, { foreignKey: 'id_enfermero' });
Enfermero.hasOne(Usuario, { foreignKey: 'id_enfermero' });

Usuario.belongsTo(Recepcionista, { foreignKey: 'id_recepcionista' });
Recepcionista.hasOne(Usuario, { foreignKey: 'id_recepcionista' });

// Asociación INDICACIONES DE ENFERMERÍA
// La indicación cuelga del parte médico; la internación se deriva de ahí (3FN).
IndicacionEnfermeria.belongsTo(ParteMedico, { foreignKey: 'id_parte_medico' });
ParteMedico.hasMany(IndicacionEnfermeria, { foreignKey: 'id_parte_medico' });

IndicacionEnfermeria.belongsTo(Enfermero, { foreignKey: 'id_enfermero' });

// Trazabilidad de anulaciones: quién anuló el registro clínico.
EvaluacionEnfermeria.belongsTo(Usuario, { foreignKey: 'id_usuario_anulacion', as: 'UsuarioAnulacion' });
IndicacionEnfermeria.belongsTo(Usuario, { foreignKey: 'id_usuario_anulacion', as: 'UsuarioAnulacion' });
Enfermero.hasMany(IndicacionEnfermeria, { foreignKey: 'id_enfermero' });

// Asociación ALERGIAS
Paciente.belongsToMany(Alergia, {
  through: PacienteAlergia,
  foreignKey: 'id_paciente',
  otherKey: 'id_alergia',
  as: 'Alergias',
});
Alergia.belongsToMany(Paciente, {
  through: PacienteAlergia,
  foreignKey: 'id_alergia',
  otherKey: 'id_paciente',
  as: 'Pacientes',
});

PacienteAlergia.belongsTo(Paciente, { foreignKey: 'id_paciente' });
Paciente.hasMany(PacienteAlergia, { foreignKey: 'id_paciente' });

PacienteAlergia.belongsTo(Alergia, { foreignKey: 'id_alergia', as: 'Alergia' });
Alergia.hasMany(PacienteAlergia, { foreignKey: 'id_alergia' });

PacienteAlergia.belongsTo(Enfermero, { foreignKey: 'id_enfermero' });
Enfermero.hasMany(PacienteAlergia, { foreignKey: 'id_enfermero' });

// Asociación ESTUDIOS
Internacion.hasMany(Estudio, { foreignKey: 'id_internacion' });
Estudio.belongsTo(Internacion, { foreignKey: 'id_internacion' });

TipoEstudio.hasMany(Estudio, { foreignKey: 'id_tipo_estudio' });
Estudio.belongsTo(TipoEstudio, { foreignKey: 'id_tipo_estudio' });

Medico.hasMany(Estudio, { foreignKey: 'id_medico' });
Estudio.belongsTo(Medico, { foreignKey: 'id_medico' });

// Asociación ANTECEDENTES DE SALUD
Paciente.hasMany(Antecedente, { foreignKey: 'id_paciente', as: 'Antecedentes' });
Antecedente.belongsTo(Paciente, { foreignKey: 'id_paciente', as: 'Paciente' });
Antecedente.belongsTo(Enfermero, { foreignKey: 'id_enfermero', as: 'Enfermero' });

Paciente.hasMany(MedicamentoPaciente, { foreignKey: 'id_paciente', as: 'Medicamentos' });
MedicamentoPaciente.belongsTo(Paciente, { foreignKey: 'id_paciente', as: 'Paciente' });
MedicamentoPaciente.belongsTo(Enfermero, { foreignKey: 'id_enfermero', as: 'Enfermero' });

Paciente.hasMany(AntecedenteFamiliar, { foreignKey: 'id_paciente', as: 'AntecedentesFamiliares' });
AntecedenteFamiliar.belongsTo(Paciente, { foreignKey: 'id_paciente', as: 'Paciente' });
AntecedenteFamiliar.belongsTo(Enfermero, { foreignKey: 'id_enfermero', as: 'Enfermero' });

// 3FN: medicamentos, parentescos y enfermedades se referencian por catálogo
// (el texto vive una sola vez en la tabla catálogo y acá solo se guarda la FK).
MedicamentoPaciente.belongsTo(Medicamento, { foreignKey: 'id_medicamento', as: 'Medicamento' });
Medicamento.hasMany(MedicamentoPaciente, { foreignKey: 'id_medicamento', as: 'MedicamentosPaciente' });

AntecedenteFamiliar.belongsTo(Parentesco, { foreignKey: 'id_parentesco', as: 'Parentesco' });
Parentesco.hasMany(AntecedenteFamiliar, { foreignKey: 'id_parentesco', as: 'AntecedentesFamiliares' });

AntecedenteFamiliar.belongsTo(Diagnostico, { foreignKey: 'id_diagnostico', as: 'Diagnostico' });
Antecedente.belongsTo(Diagnostico, { foreignKey: 'id_diagnostico', as: 'Diagnostico' });
Diagnostico.hasMany(Antecedente, { foreignKey: 'id_diagnostico', as: 'Antecedentes' });
Diagnostico.hasMany(AntecedenteFamiliar, { foreignKey: 'id_diagnostico', as: 'AntecedentesFamiliares' });