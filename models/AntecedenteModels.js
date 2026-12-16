const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");
const Diagnostico = require("./DiagnosticoModels");

class Antecedente extends Model {};

Antecedente.init(
    {
        id_antecedente: {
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
        tipo: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isIn: [["Enfermedad", "Cirugía", "Otro"]],
            },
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
        // 3FN: la descripción vive en el catálogo `diagnostico` (id_diagnostico).
        // El getter la expone para que las vistas sigan leyendo `descripcion`.
        descripcion: {
            type: DataTypes.VIRTUAL,
            get() {
                return this.Diagnostico ? this.Diagnostico.descripcion : "";
            },
        },
        fecha: {
            type: DataTypes.DATE,
            allowNull: true,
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
        modelName: "Antecedente",
        tableName: "antecedente",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Antecedente;
