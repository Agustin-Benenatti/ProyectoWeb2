const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Alergia = require("./AlergiaModels");
const Enfermero = require("./EnfermeroModels");

class PacienteAlergia extends Model {};

PacienteAlergia.init(
    {
        id_paciente_alergia: {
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
        id_alergia: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Alergia,
                key: "id_alergia",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        gravedad: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        observaciones: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        fecha_registro: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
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
    },
    {
        sequelize,
        modelName: "PacienteAlergia",
        tableName: "paciente_alergia",
        freezeTableName: true,
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ["id_paciente", "id_alergia"],
            },
        ],
    }
)

module.exports = PacienteAlergia;
