const bcrypt = require("bcryptjs");
const sequelize = require("../config/db");

// Modelos: se cargan todos para que sync({ force: true }) reinicie la base completa.
const TipoAdmision = require("../models/TipoAdmisionModels");
const ObraSocial = require("../models/ObraSocialModels");
const MotivoInternacion = require("../models/MotivoInternacionModels");
const Ala = require("../models/AlaModels");
const Habitacion = require("../models/HabitacionModels");
const Cama = require("../models/CamaModels");
const Paciente = require("../models/PacienteModels");
const CuidadoPaciente = require("../models/CuidadosPacienteModels");
const Especializacion = require("../models/EspecializacionModels");
const Medico = require("../models/MedicoModels");
const Enfermero = require("../models/EnfermeroModels");
const Recepcionista = require("../models/RecepcionistaModels");
const Usuario = require("../models/UsuarioModels");
const Admision = require("../models/AdmisionModels");
const Internacion = require("../models/InternacionModels");
const AsignacionCama = require("../models/AsignacionCamaModels");
const EvaluacionEnfermeria = require("../models/EvaluacionEnfermeriaModels");
const ParteMedico = require("../models/ParteMedicoModels");
const Diagnostico = require("../models/DiagnosticoModels");
const Tratamiento = require("../models/TratamientoModels");
const ContactoEmergencia = require("../models/ContactoEmergenciaModels");
const IndicacionEnfermeria = require("../models/IndicacionEnfermeriaModels");
const Alergia = require("../models/AlergiaModels");
const PacienteAlergia = require("../models/PacienteAlergiaModels");
const TipoEstudio = require("../models/TipoEstudioModels");
const Estudio = require("../models/EstudioModels");
const Antecedente = require("../models/AntecedenteModels");
const MedicamentoPaciente = require("../models/MedicamentoPacienteModels");
const AntecedenteFamiliar = require("../models/AntecedenteFamiliarModels");
const { catalogoMedicamento, catalogoParentesco, catalogoDiagnostico } = require("../utils/antecedentes");

const SALT_ROUNDS = 10;

// El campo "rol" de cada cuenta solo se usa para saber a qué persona vincularla;
// el rol real lo deriva el modelo usuario a partir del vínculo (sin vínculo = admin).
const CUENTAS = [
  { email: "admin@admin.com", password: "admin", rol: "admin" },
  { email: "medico@medico.com", password: "medico", rol: "medico" },
  { email: "enfermero@enfermero.com", password: "enfermero", rol: "enfermero" },
  { email: "recep@recep.com", password: "recep", rol: "recepcionista" },
];

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

async function seed() {
  try {
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
    await sequelize.sync({ force: true });
    await sequelize.query("SET FOREIGN_KEY_CHECKS = 1");

    // ---------------------------------------------------------------------
    // Catálogos base
    // ---------------------------------------------------------------------
    const tiposAdmision = await TipoAdmision.bulkCreate([
      { nombre: "Emergencia" },
      { nombre: "Urgencia" },
      { nombre: "Consulta programada" },
      { nombre: "Derivacion" },
    ]);
    const [tipoEmergencia, tipoUrgencia, tipoConsulta] = tiposAdmision;

    const obrasSociales = await ObraSocial.bulkCreate([
      { nombre: "DOSEP" },
      { nombre: "OSDE" },
      { nombre: "PAMI" },
      { nombre: "DOSPU" },
      { nombre: "MEDIFE" },
    ]);

    const motivos = await MotivoInternacion.bulkCreate([
      { nombre_motivo: "Cirugía" },
      { nombre_motivo: "Neumonía" },
      { nombre_motivo: "Infarto agudo de miocardio" },
      { nombre_motivo: "Apendicitis" },
      { nombre_motivo: "Fractura de fémur" },
      { nombre_motivo: "Accidente cerebrovascular" },
      { nombre_motivo: "Insuficiencia renal" },
      { nombre_motivo: "Diabetes descompensada" },
      { nombre_motivo: "COVID-19" },
      { nombre_motivo: "Asma severa" },
      { nombre_motivo: "Cirugía programada" },
      { nombre_motivo: "Hemorragia digestiva" },
      { nombre_motivo: "Infección urinaria" },
      { nombre_motivo: "Pancreatitis" },
      { nombre_motivo: "Embolia pulmonar" },
      { nombre_motivo: "Traumatismo craneoencefálico" },
      { nombre_motivo: "Hipertensión descompensada" },
      { nombre_motivo: "Reacción alérgica grave" },
      { nombre_motivo: "Deshidratación severa" },
    ]);
    const motivoPorNombre = Object.fromEntries(motivos.map((m) => [m.nombre_motivo, m]));

    const alas = await Ala.bulkCreate([
      { nombre_ala: "Cuidados Intermedios" },
      { nombre_ala: "Rehabilitacion" },
      { nombre_ala: "Terapia Intensiva" },
      { nombre_ala: "Unidad de Emergencias" },
    ]);

    const habitaciones = [];
    for (let ala = 1; ala <= 4; ala++) {
      for (let i = 1; i <= 10; i++) {
        habitaciones.push({
          id_ala: alas[ala - 1].id_ala,
          nro_habitacion: ala * 100 + i,
          estado: true,
        });
      }
    }
    const habitacionesCreadas = await Habitacion.bulkCreate(habitaciones);
    const habitacionPorNro = Object.fromEntries(
      habitacionesCreadas.map((h) => [h.nro_habitacion, h])
    );

    const camas = [];
    for (const habitacion of habitacionesCreadas) {
      camas.push(
        { id_habitacion: habitacion.id_habitacion, numero_cama: 1, estado: true, higiene: true }
      );

      // Las primeras 5 habitaciones de cada ala tienen 2 camas; el resto, 1.
      if (habitacion.nro_habitacion % 100 <= 5) {
        camas.push(
          { id_habitacion: habitacion.id_habitacion, numero_cama: 2, estado: true, higiene: true }
        );
      }
    }
    const camasCreadas = await Cama.bulkCreate(camas);
    const camaDe = (nroHabitacion, numero) =>
      camasCreadas.find(
        (c) =>
          c.id_habitacion === habitacionPorNro[nroHabitacion].id_habitacion &&
          c.numero_cama === numero
      );

    const cuidados = await CuidadoPaciente.bulkCreate([
      { descripcion: "Control de signos vitales" },
      { descripcion: "Administración de medicación" },
      { descripcion: "Higiene y confort del paciente" },
      { descripcion: "Curaciones y control de heridas" },
      { descripcion: "Oxigenoterapia" },
      { descripcion: "Control de glucemia" },
      { descripcion: "Movilización y cambios de posición" },
      { descripcion: "Control de ingesta y diuresis" },
    ]);

    const alergias = await Alergia.bulkCreate([
      { nombre: "Penicilina", tipo: "Medicamentosa" },
      { nombre: "Amoxicilina", tipo: "Medicamentosa" },
      { nombre: "Cefalosporinas", tipo: "Medicamentosa" },
      { nombre: "Sulfonamidas", tipo: "Medicamentosa" },
      { nombre: "Aspirina / AINEs", tipo: "Medicamentosa" },
      { nombre: "Codeína", tipo: "Medicamentosa" },
      { nombre: "Morfina", tipo: "Medicamentosa" },
      { nombre: "Yodo / Contraste yodado", tipo: "Medicamentosa" },
      { nombre: "Anestésicos locales", tipo: "Medicamentosa" },
      { nombre: "Látex", tipo: "Ambiental" },
      { nombre: "Mariscos", tipo: "Alimentaria" },
      { nombre: "Frutos secos", tipo: "Alimentaria" },
      { nombre: "Lácteos", tipo: "Alimentaria" },
      { nombre: "Polen", tipo: "Ambiental" },
      { nombre: "Ácaros", tipo: "Ambiental" },
    ]);
    const alergiaPorNombre = Object.fromEntries(alergias.map((a) => [a.nombre, a]));

    const tiposEstudio = await TipoEstudio.bulkCreate([
      { nombre: "Laboratorio" },
      { nombre: "Radiografía" },
      { nombre: "Resonancia magnética" },
      { nombre: "Tomografía" },
      { nombre: "Ecografía" },
    ]);

    // ---------------------------------------------------------------------
    // Personal y usuarios
    // ---------------------------------------------------------------------
    const especializaciones = await Especializacion.bulkCreate([
      { nombre_especializacion: "Clínica Médica" },
      { nombre_especializacion: "Cardiología" },
      { nombre_especializacion: "Pediatría" },
      { nombre_especializacion: "Cirugía General" },
      { nombre_especializacion: "Infectología" },
    ]);

    const medicos = await Medico.bulkCreate([
      {
        id_especializacion: especializaciones[0].id_especializacion,
        nro_matricula: 1001,
        nombre: "Juan",
        apellido: "Pérez",
        documento: "20111222",
        celular: "3815551234",
        estado: true,
      },
      {
        id_especializacion: especializaciones[1].id_especializacion,
        nro_matricula: 1002,
        nombre: "Laura",
        apellido: "Sánchez",
        documento: "27123456",
        celular: "3815551235",
        estado: true,
      },
      {
        id_especializacion: especializaciones[3].id_especializacion,
        nro_matricula: 1003,
        nombre: "Pablo",
        apellido: "Ramírez",
        documento: "28123457",
        celular: "3815551236",
        estado: true,
      },
    ]);

    const enfermeros = await Enfermero.bulkCreate([
      {
        nro_matricula: 2001,
        nombre: "María",
        apellido: "Gómez",
        documento: "30222333",
        celular: "3815552345",
        estado: true,
      },
      {
        nro_matricula: 2002,
        nombre: "Carlos",
        apellido: "Díaz",
        documento: "31222334",
        celular: "3815552346",
        estado: true,
      },
    ]);

    const recepcionistas = await Recepcionista.bulkCreate([
      {
        nombre: "Ana",
        apellido: "Rodríguez",
        documento: "30111222",
        celular: "3815553456",
        estado: true,
      },
      {
        nombre: "Lucía",
        apellido: "Fernández",
        documento: "30111223",
        celular: "3815553457",
        estado: true,
      },
    ]);

    // ---------------------------------------------------------------------
    // Pacientes
    // ---------------------------------------------------------------------
    const pacientes = await Paciente.bulkCreate([
      {
        id_obra_social: obrasSociales[0].id_obra_social,
        nombre: "Sofía",
        apellido: "Martínez",
        dni: "11223344",
        telefono: "1144556677",
        fecha_nacimiento: "1992-08-15",
        direccion: "Av. Illia 500",
        sexo: "Femenino",
        altura: 165,
        peso: 60,
        estado: true,
        pacientenn: false,
        alergias_verificadas: true,
        fecha_verificacion_alergias: daysAgo(1),
      },
      {
        id_obra_social: obrasSociales[1].id_obra_social,
        nombre: "Lucas",
        apellido: "Fernández",
        dni: "22334455",
        telefono: "1133221100",
        fecha_nacimiento: "1988-03-10",
        direccion: "Calle España 245",
        sexo: "Masculino",
        altura: 178,
        peso: 75,
        estado: true,
        pacientenn: false,
        alergias_verificadas: true,
        fecha_verificacion_alergias: daysAgo(1),
      },
      {
        id_obra_social: obrasSociales[2].id_obra_social,
        nombre: "Valentina",
        apellido: "López",
        dni: "33445566",
        telefono: "1177889900",
        fecha_nacimiento: "1995-12-20",
        direccion: "B° Jardín 123",
        sexo: "Femenino",
        altura: 170,
        peso: 65,
        estado: true,
        pacientenn: false,
        alergias_verificadas: false,
        fecha_verificacion_alergias: null,
      },
      {
        id_obra_social: obrasSociales[3].id_obra_social,
        nombre: "Martín",
        apellido: "González",
        dni: "44556677",
        telefono: "1155667788",
        fecha_nacimiento: "1975-07-04",
        direccion: "Calle Mitre 456",
        sexo: "Masculino",
        altura: 180,
        peso: 85,
        estado: true,
        pacientenn: false,
        alergias_verificadas: true,
        fecha_verificacion_alergias: daysAgo(2),
      },
      {
        id_obra_social: obrasSociales[4].id_obra_social,
        nombre: "Camila",
        apellido: "Rojas",
        dni: "55667788",
        telefono: "1166778899",
        fecha_nacimiento: "2000-01-30",
        direccion: "Av. Perón 789",
        sexo: "Femenino",
        altura: 160,
        peso: 55,
        estado: true,
        pacientenn: false,
        alergias_verificadas: true,
        fecha_verificacion_alergias: daysAgo(1),
      },
      {
        id_obra_social: null,
        nombre: "Ignacio",
        apellido: "Pérez",
        dni: "66778899",
        telefono: "1199887766",
        fecha_nacimiento: "1999-09-09",
        direccion: "Mi casa",
        sexo: "Masculino",
        altura: 175,
        peso: 70,
        estado: true,
        pacientenn: false,
        alergias_verificadas: false,
        fecha_verificacion_alergias: null,
      },
      {
        id_obra_social: null,
        nombre: "NN",
        apellido: "NN",
        dni: "NN-DEMO-001",
        telefono: "0000000000",
        fecha_nacimiento: new Date(),
        direccion: "Desconocida",
        sexo: "Sin especificar",
        altura: null,
        peso: null,
        estado: true,
        pacientenn: true,
        alergias_verificadas: false,
        fecha_verificacion_alergias: null,
      },
    ]);

    // El NN demo sigue la convención del sistema: DNI provisorio NN-<nro de ficha>.
    const nnDemo = pacientes.find((p) => p.pacientenn);
    if (nnDemo) {
      await nnDemo.update({ dni: "NN-" + String(nnDemo.id_paciente).padStart(3, "0") });
    }

    const contactosSeed = [
      { id_paciente: pacientes[0].id_paciente, nombre_contacto: "Carlos Martínez", telefono: "1144550001", relacion: "Padre" },
      { id_paciente: pacientes[1].id_paciente, nombre_contacto: "Laura Fernández", telefono: "1133220002", relacion: "Madre" },
      { id_paciente: pacientes[2].id_paciente, nombre_contacto: "Roberto López", telefono: "1177880003", relacion: "Padre" },
      { id_paciente: pacientes[3].id_paciente, nombre_contacto: "Ana González", telefono: "1155660004", relacion: "Esposa" },
      { id_paciente: pacientes[4].id_paciente, nombre_contacto: "Diego Rojas", telefono: "1166770005", relacion: "Hermano" },
      { id_paciente: pacientes[5].id_paciente, nombre_contacto: "Marta Pérez", telefono: "1199880006", relacion: "Madre" },
    ];

    // 3FN: la relación del contacto se guarda en el catálogo `parentesco`.
    await ContactoEmergencia.bulkCreate(
      await Promise.all(
        contactosSeed.map(async (c) => {
          const parentesco = await catalogoParentesco(c.relacion);
          const { relacion, ...resto } = c;
          return { ...resto, id_parentesco: parentesco.id_parentesco };
        })
      )
    );

    await PacienteAlergia.bulkCreate([
      {
        id_paciente: pacientes[0].id_paciente,
        id_alergia: alergiaPorNombre["Penicilina"].id_alergia,
        fecha_registro: daysAgo(1),
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
      },
      {
        id_paciente: pacientes[0].id_paciente,
        id_alergia: alergiaPorNombre["Látex"].id_alergia,
        fecha_registro: daysAgo(1),
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
      },
      {
        id_paciente: pacientes[3].id_paciente,
        id_alergia: alergiaPorNombre["Mariscos"].id_alergia,
        fecha_registro: daysAgo(2),
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
      },
    ]);

    // Pacientes con antecedentes verificados (aunque no tengan registros).
    await Paciente.update(
      { antecedentes_verificados: true, fecha_verificacion_antecedentes: daysAgo(1) },
      {
        where: {
          id_paciente: [
            pacientes[0].id_paciente,
            pacientes[1].id_paciente,
            pacientes[3].id_paciente,
            pacientes[4].id_paciente,
          ],
        },
      }
    );

    const antecedentesSeed = [
      {
        id_paciente: pacientes[0].id_paciente,
        tipo: "Enfermedad",
        descripcion: "Asma",
        fecha: daysAgo(3650),
        observaciones: "Controlada con inhalador.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[0].id_paciente,
        tipo: "Cirugía",
        descripcion: "Apendicectomía",
        fecha: daysAgo(2000),
        observaciones: "Sin complicaciones.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[1].id_paciente,
        tipo: "Enfermedad",
        descripcion: "Hipertensión arterial",
        fecha: daysAgo(1500),
        observaciones: "En tratamiento.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[3].id_paciente,
        tipo: "Cirugía",
        descripcion: "Artroplastia de cadera",
        fecha: daysAgo(400),
        observaciones: "Prótesis total.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(2),
      },
    ];

    // 3FN: las descripciones se guardan una sola vez en el catálogo `diagnostico`.
    await Antecedente.bulkCreate(
      await Promise.all(
        antecedentesSeed.map(async (a) => {
          const diagnostico = await catalogoDiagnostico(a.descripcion);
          const { descripcion, ...resto } = a;
          return { ...resto, id_diagnostico: diagnostico.id_diagnostico };
        })
      )
    );

    const medicamentosSeed = [
      {
        id_paciente: pacientes[0].id_paciente,
        nombre: "Salbutamol",
        dosis: "100 mcg",
        frecuencia: "Según necesidad",
        fecha_inicio: daysAgo(3650),
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[1].id_paciente,
        nombre: "Enalapril",
        dosis: "10 mg",
        frecuencia: "Cada 12 horas",
        fecha_inicio: daysAgo(1500),
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
    ];

    // 3FN: los nombres se guardan una sola vez en el catálogo `medicamento`.
    await MedicamentoPaciente.bulkCreate(
      await Promise.all(
        medicamentosSeed.map(async (m) => {
          const medicamento = await catalogoMedicamento(m.nombre);
          const { nombre, ...resto } = m;
          return { ...resto, id_medicamento: medicamento.id_medicamento };
        })
      )
    );

    const familiaresSeed = [
      {
        id_paciente: pacientes[0].id_paciente,
        familiar: "Madre",
        enfermedad: "Hipertensión",
        observaciones: "Diagnosticada a los 60 años.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[1].id_paciente,
        familiar: "Padre",
        enfermedad: "Diabetes tipo 2",
        observaciones: "En tratamiento con insulina.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
      {
        id_paciente: pacientes[2].id_paciente,
        familiar: "Abuela",
        enfermedad: "Diabetes tipo 2",
        observaciones: "Sin datos adicionales.",
        id_enfermero: enfermeros[0].id_enfermero,
        estado: true,
        fecha_registro: daysAgo(1),
      },
    ];

    // 3FN: parentescos y enfermedades se guardan en sus catálogos.
    await AntecedenteFamiliar.bulkCreate(
      await Promise.all(
        familiaresSeed.map(async (f) => {
          const parentesco = await catalogoParentesco(f.familiar);
          const diagnostico = await catalogoDiagnostico(f.enfermedad);
          const { familiar, enfermedad, ...resto } = f;
          return {
            ...resto,
            id_parentesco: parentesco.id_parentesco,
            id_diagnostico: diagnostico.id_diagnostico,
          };
        })
      )
    );

    // ---------------------------------------------------------------------
    // Catálogos clínicos
    // ---------------------------------------------------------------------
    const diagnosticos = await Diagnostico.bulkCreate([
      { descripcion: "Apendicitis aguda" },
      { descripcion: "Neumonía" },
      { descripcion: "COVID-19" },
      { descripcion: "Fractura de fémur" },
      { descripcion: "Mejoría clínica" },
    ]);
    const diagPorNombre = Object.fromEntries(diagnosticos.map((d) => [d.descripcion, d]));

    const tratamientos = await Tratamiento.bulkCreate([
      { descripcion: "Cirugía y antibióticos" },
      { descripcion: "Antibióticos y oxígeno" },
      { descripcion: "Hidratación y control de signos vitales" },
      { descripcion: "Analgesia y reposo" },
      { descripcion: "Alta progresiva y control ambulatorio" },
    ]);
    const tratPorNombre = Object.fromEntries(tratamientos.map((t) => [t.descripcion, t]));

    // ---------------------------------------------------------------------
    // Admisiones
    // ---------------------------------------------------------------------
    const admisiones = await Admision.bulkCreate([
      { id_paciente: pacientes[0].id_paciente, id_tipo_admision: tipoEmergencia.id_tipo_admision, fecha_admision: daysAgo(2), estado: true },
      { id_paciente: pacientes[1].id_paciente, id_tipo_admision: tipoUrgencia.id_tipo_admision, fecha_admision: daysAgo(1), estado: true },
      { id_paciente: pacientes[2].id_paciente, id_tipo_admision: tipoConsulta.id_tipo_admision, fecha_admision: daysAgo(0), estado: true },
      { id_paciente: pacientes[3].id_paciente, id_tipo_admision: tipoEmergencia.id_tipo_admision, fecha_admision: daysAgo(7), estado: true },
      { id_paciente: pacientes[4].id_paciente, id_tipo_admision: tipoEmergencia.id_tipo_admision, fecha_admision: daysAgo(3), estado: true },
      { id_paciente: pacientes[5].id_paciente, id_tipo_admision: tipoUrgencia.id_tipo_admision, fecha_admision: daysAgo(0), estado: true },
      { id_paciente: pacientes[6].id_paciente, id_tipo_admision: tipoEmergencia.id_tipo_admision, fecha_admision: daysAgo(0), estado: true },
    ]);

    // ---------------------------------------------------------------------
    // Internaciones
    // ---------------------------------------------------------------------
    const internaciones = await Internacion.bulkCreate([
      {
        id_habitacion: habitacionPorNro[101].id_habitacion,
        id_admision: admisiones[0].id_admision,
        id_motivo_internacion: motivoPorNombre["Apendicitis"].id_motivo_internacion,
        fecha_ingreso: daysAgo(2),
        estado: true,
      },
      {
        id_habitacion: habitacionPorNro[102].id_habitacion,
        id_admision: admisiones[1].id_admision,
        id_motivo_internacion: motivoPorNombre["Neumonía"].id_motivo_internacion,
        fecha_ingreso: daysAgo(1),
        estado: true,
      },
      {
        id_habitacion: habitacionPorNro[104].id_habitacion,
        id_admision: admisiones[3].id_admision,
        id_motivo_internacion: motivoPorNombre["Fractura de fémur"].id_motivo_internacion,
        fecha_ingreso: daysAgo(7),
        fecha_salida: daysAgo(1),
        estado: false,
        indicaciones_alta: "Reposo relativo y control de herida quirúrgica.",
        receta_alta: "Analgésicos cada 8 horas por 5 días.",
        seguimiento_alta: "Control por consultorio en 7 días.",
      },
      {
        id_habitacion: habitacionPorNro[103].id_habitacion,
        id_admision: admisiones[4].id_admision,
        id_motivo_internacion: motivoPorNombre["COVID-19"].id_motivo_internacion,
        fecha_ingreso: daysAgo(3),
        estado: true,
      },
      {
        id_habitacion: habitacionPorNro[105].id_habitacion,
        id_admision: admisiones[5].id_admision,
        id_motivo_internacion: motivoPorNombre["Cirugía"].id_motivo_internacion,
        fecha_ingreso: daysAgo(0),
        estado: true,
      },
    ]);

    await AsignacionCama.bulkCreate([
      { id_internacion: internaciones[0].id_internacion, id_cama: camaDe(101, 1).id_cama },
      { id_internacion: internaciones[1].id_internacion, id_cama: camaDe(102, 1).id_cama },
      { id_internacion: internaciones[2].id_internacion, id_cama: camaDe(104, 1).id_cama },
      { id_internacion: internaciones[3].id_internacion, id_cama: camaDe(103, 1).id_cama },
      { id_internacion: internaciones[4].id_internacion, id_cama: camaDe(105, 1).id_cama },
    ]);

    // Camas ocupadas por internaciones activas.
    await camaDe(101, 1).update({ estado: false, higiene: true });
    await camaDe(102, 1).update({ estado: false, higiene: true });
    await camaDe(103, 1).update({ estado: false, higiene: true });
    await camaDe(105, 1).update({ estado: false, higiene: true });
    // Cama liberada por el alta: libre pero sucia.
    await camaDe(104, 1).update({ estado: true, higiene: false });

    // ---------------------------------------------------------------------
    // Evaluaciones de enfermería
    // ---------------------------------------------------------------------
    await EvaluacionEnfermeria.bulkCreate([
      {
        id_enfermero: enfermeros[0].id_enfermero,
        id_internacion: internaciones[0].id_internacion,
        id_cuidado_paciente: cuidados[0].id_cuidado_paciente,
        sintomas: "Dolor abdominal y fiebre",
        presion_arterial: "120/80",
        frecuencia_cardiaca: 88,
        frecuencia_respiratoria: 18,
        temperatura: 38.2,
        plan_cuidados: "Control de signos vitales cada 4 horas",
        observaciones: "Paciente estable, dolor controlado.",
        fecha_evaluacion: daysAgo(2),
      },
      {
        id_enfermero: enfermeros[0].id_enfermero,
        id_internacion: internaciones[1].id_internacion,
        id_cuidado_paciente: cuidados[4].id_cuidado_paciente,
        sintomas: "Tos y dificultad respiratoria",
        presion_arterial: "130/85",
        frecuencia_cardiaca: 92,
        frecuencia_respiratoria: 24,
        temperatura: 37.8,
        plan_cuidados: "Oxigenoterapia y control de saturación",
        observaciones: "Requiere oxígeno suplementario.",
        fecha_evaluacion: daysAgo(1),
      },
      {
        id_enfermero: enfermeros[0].id_enfermero,
        id_internacion: internaciones[3].id_internacion,
        id_cuidado_paciente: cuidados[0].id_cuidado_paciente,
        sintomas: "Fiebre y malestar general",
        presion_arterial: "118/76",
        frecuencia_cardiaca: 84,
        frecuencia_respiratoria: 20,
        temperatura: 38.5,
        plan_cuidados: "Hidratación y control de signos vitales",
        observaciones: "Paciente con COVID-19.",
        fecha_evaluacion: daysAgo(3),
      },
      {
        id_enfermero: enfermeros[1].id_enfermero,
        id_internacion: internaciones[3].id_internacion,
        id_cuidado_paciente: cuidados[1].id_cuidado_paciente,
        sintomas: "Mejoría de la fiebre",
        presion_arterial: "120/80",
        frecuencia_cardiaca: 80,
        frecuencia_respiratoria: 18,
        temperatura: 37.1,
        plan_cuidados: "Continuar hidratación y control",
        observaciones: "Evolución favorable.",
        fecha_evaluacion: daysAgo(1),
      },
      {
        id_enfermero: enfermeros[0].id_enfermero,
        id_internacion: internaciones[4].id_internacion,
        id_cuidado_paciente: cuidados[3].id_cuidado_paciente,
        sintomas: "Dolor postoperatorio",
        presion_arterial: "125/82",
        frecuencia_cardiaca: 86,
        frecuencia_respiratoria: 18,
        temperatura: 36.9,
        plan_cuidados: "Curaciones y analgesia",
        observaciones: "Pendiente de evaluación médica.",
        fecha_evaluacion: daysAgo(0),
      },
    ]);

    // ---------------------------------------------------------------------
    // Partes médicos
    // ---------------------------------------------------------------------
    const partes = await ParteMedico.bulkCreate([
      {
        id_internacion: internaciones[0].id_internacion,
        id_medico: medicos[0].id_medico,
        id_diagnostico: diagPorNombre["Apendicitis aguda"].id_diagnostico,
        id_tratamiento: tratPorNombre["Cirugía y antibióticos"].id_tratamiento,
        fecha: daysAgo(2),
      },
      {
        id_internacion: internaciones[1].id_internacion,
        id_medico: medicos[0].id_medico,
        id_diagnostico: diagPorNombre["Neumonía"].id_diagnostico,
        id_tratamiento: tratPorNombre["Antibióticos y oxígeno"].id_tratamiento,
        fecha: daysAgo(1),
      },
      {
        id_internacion: internaciones[2].id_internacion,
        id_medico: medicos[2].id_medico,
        id_diagnostico: diagPorNombre["Fractura de fémur"].id_diagnostico,
        id_tratamiento: tratPorNombre["Analgesia y reposo"].id_tratamiento,
        fecha: daysAgo(6),
      },
      {
        id_internacion: internaciones[3].id_internacion,
        id_medico: medicos[0].id_medico,
        id_diagnostico: diagPorNombre["COVID-19"].id_diagnostico,
        id_tratamiento: tratPorNombre["Hidratación y control de signos vitales"].id_tratamiento,
        fecha: daysAgo(3),
      },
      {
        id_internacion: internaciones[3].id_internacion,
        id_medico: medicos[0].id_medico,
        id_diagnostico: diagPorNombre["Mejoría clínica"].id_diagnostico,
        id_tratamiento: tratPorNombre["Alta progresiva y control ambulatorio"].id_tratamiento,
        fecha: daysAgo(1),
      },
    ]);

    // ---------------------------------------------------------------------
    // Indicaciones a enfermería
    // ---------------------------------------------------------------------
    await IndicacionEnfermeria.bulkCreate([
      {
        id_internacion: internaciones[0].id_internacion,
        id_parte_medico: partes[0].id_parte_medico,
        descripcion: "Cirugía y antibióticos",
        estado: "realizada",
        fecha_indicacion: daysAgo(2),
        fecha_realizacion: daysAgo(2),
        id_enfermero: enfermeros[0].id_enfermero,
      },
      {
        id_internacion: internaciones[1].id_internacion,
        id_parte_medico: partes[1].id_parte_medico,
        descripcion: "Antibióticos y oxígeno",
        estado: "pendiente",
        fecha_indicacion: daysAgo(1),
      },
      {
        id_internacion: internaciones[2].id_internacion,
        id_parte_medico: partes[2].id_parte_medico,
        descripcion: "Analgesia y reposo",
        estado: "realizada",
        fecha_indicacion: daysAgo(6),
        fecha_realizacion: daysAgo(5),
        id_enfermero: enfermeros[0].id_enfermero,
      },
      {
        id_internacion: internaciones[3].id_internacion,
        id_parte_medico: partes[3].id_parte_medico,
        descripcion: "Hidratación y control de signos vitales",
        estado: "realizada",
        fecha_indicacion: daysAgo(3),
        fecha_realizacion: daysAgo(3),
        id_enfermero: enfermeros[0].id_enfermero,
      },
      {
        id_internacion: internaciones[3].id_internacion,
        id_parte_medico: partes[4].id_parte_medico,
        descripcion: "Alta progresiva y control ambulatorio",
        estado: "pendiente",
        fecha_indicacion: daysAgo(1),
      },
    ]);

    // ---------------------------------------------------------------------
    // Estudios
    // ---------------------------------------------------------------------
    await Estudio.bulkCreate([
      {
        id_internacion: internaciones[0].id_internacion,
        id_tipo_estudio: tiposEstudio[0].id_tipo_estudio,
        id_medico: medicos[0].id_medico,
        descripcion: "Hemograma completo",
        resultado: "Leucocitosis",
        estado: "realizado",
        fecha_solicitud: daysAgo(2),
        fecha_resultado: daysAgo(2),
      },
      {
        id_internacion: internaciones[1].id_internacion,
        id_tipo_estudio: tiposEstudio[1].id_tipo_estudio,
        id_medico: medicos[0].id_medico,
        descripcion: "Radiografía de tórax",
        resultado: null,
        estado: "solicitado",
        fecha_solicitud: daysAgo(1),
      },
      {
        id_internacion: internaciones[3].id_internacion,
        id_tipo_estudio: tiposEstudio[3].id_tipo_estudio,
        id_medico: medicos[0].id_medico,
        descripcion: "Tomografía de tórax",
        resultado: "Infiltrado bilateral",
        estado: "realizado",
        fecha_solicitud: daysAgo(3),
        fecha_resultado: daysAgo(2),
      },
    ]);

    // ---------------------------------------------------------------------
    // Usuarios
    // ---------------------------------------------------------------------
    const hashes = await Promise.all(
      CUENTAS.map((cuenta) => bcrypt.hash(cuenta.password, SALT_ROUNDS))
    );

    const usuarios = CUENTAS.map((cuenta, index) => ({
      email: cuenta.email,
      password: hashes[index],
      debe_cambiar_password: false,
      id_medico: cuenta.rol === "medico" ? medicos[0].id_medico : null,
      id_enfermero: cuenta.rol === "enfermero" ? enfermeros[0].id_enfermero : null,
      id_recepcionista:
        cuenta.rol === "recepcionista" ? recepcionistas[0].id_recepcionista : null,
      estado: true,
    }));

    await Usuario.bulkCreate(usuarios);

    console.log("Datos de demostración cargados correctamente.");
    console.log(
      `Pacientes: ${pacientes.length} | Admisiones: ${admisiones.length} | Internaciones: ${internaciones.length}`
    );
    console.log(
      `Evaluaciones: 5 | Partes médicos: ${partes.length} | Indicaciones: 5 | Estudios: 3`
    );
    console.log(`Usuarios creados: ${usuarios.map((u) => u.email).join(", ")}`);
  } catch (error) {
    console.error("Error al insertar datos iniciales:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();
