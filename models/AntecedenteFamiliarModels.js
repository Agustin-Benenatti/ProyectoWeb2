const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");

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
            onDelete: "CASCADE",
        },
        familiar: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        enfermedad: {
            type: DataTypes.STRING,
            allowNull: false,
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
