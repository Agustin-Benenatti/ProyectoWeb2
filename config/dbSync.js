const sequelize = require("./db")
const aplicarIntegridad = require("./dbConstraints");

require("../models/AdmisionModels");
require("../models/CamaModels");
require("../models/EnfermeroModels");
require("../models/EvaluacionEnfermeriaModels");
require("../models/HabitacionModels");
require("../models/InternacionModels");
require("../models/MedicoModels");
require("../models/PacienteModels");
require("../models/ParteMedicoModels");
require("../models/ContactoEmergenciaModels");
require("../models/CuidadosPacienteModels");
require("../models/DiagnosticoModels");
require("../models/EspecializacionModels");
require("../models/MotivoInternacionModels");
require("../models/ObraSocialModels");
require("../models/TipoAdmisionModels");
require("../models/TratamientoModels");
require("../models/AlaModels");
require("../models/AsignacionCamaModels");
require("../models/RecepcionistaModels");
require("../models/UsuarioModels");
require("../models/IndicacionEnfermeriaModels");
require("../models/AlergiaModels");
require("../models/PacienteAlergiaModels");
require("../models/TipoEstudioModels");
require("../models/EstudioModels");
require("../models/AntecedenteModels");
require("../models/MedicamentoPacienteModels");
require("../models/MedicamentoModels");
require("../models/ParentescoModels");
require("../models/AntecedenteFamiliarModels");



(async () => {
    try {
      console.log("Conectando a la base de datos...");
      await sequelize.sync({ force: false }); //force, borra todos los datos de la bd y los vuelve a crear
      await aplicarIntegridad();
      console.log("¡Las tablas fueron creadas con éxito!");
      await sequelize.close();
    } catch (error) {
      console.error("Error en la base de datos:", error);
      await sequelize.close().catch(() => {});
    }
  })();