const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");

class MedicamentoPaciente extends Model {};

MedicamentoPaciente.init(
    {
        id_medicamento_paciente: {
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
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        dosis: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        frecuencia: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        fecha_inicio: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        fecha_fin: {
            type: DataTypes.DATE,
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
        modelName: "MedicamentoPaciente",
        tableName: "medicamento_paciente",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = MedicamentoPaciente;
