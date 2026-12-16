const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");
const Parentesco = require("./ParentescoModels");
const Diagnostico = require("./DiagnosticoModels");

class AntecedenteFamiliar extends Model {};

AntecedenteFamiliar.init(
    {
        id_antecedente_familiar: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_paciente: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Paciente,
                key: "id_paciente",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        id_parentesco: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Parentesco,
                key: "id_parentesco",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        id_diagnostico: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Diagnostico,
                key: "id_diagnostico",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        // 3FN: el parentesco vive en el catálogo `parentesco` y la enfermedad
        // en el catálogo `diagnostico`. Los getters exponen el texto para que
        // las vistas sigan leyendo `familiar` y `enfermedad`.
        familiar: {
            type: DataTypes.VIRTUAL,
            get() {
                return this.Parentesco ? this.Parentesco.nombre : "";
            },
        },
        enfermedad: {
            type: DataTypes.VIRTUAL,
            get() {
                return this.Diagnostico ? this.Diagnostico.descripcion : "";
            },
        },
        observaciones: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        id_enfermero: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Enfermero,
                key: "id_enfermero",
            },
            onDelete: "SET NULL",
            onUpdate: "NO ACTION",
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        fecha_registro: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        sequelize,
        modelName: "AntecedenteFamiliar",
        tableName: "antecedente_familiar",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = AntecedenteFamiliar;
