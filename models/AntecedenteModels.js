const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");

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
            onDelete: "CASCADE",
        },
        tipo: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isIn: [["Enfermedad", "Cirugía", "Otro"]],
            },
        },
        descripcion: {
            type: DataTypes.STRING,
            allowNull: false,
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
