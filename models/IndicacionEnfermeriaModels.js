const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Internacion = require("./InternacionModels");
const ParteMedico = require("./ParteMedicoModels");
const Enfermero = require("./EnfermeroModels");

class IndicacionEnfermeria extends Model {};

IndicacionEnfermeria.init(
    {
        id_indicacion: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_internacion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Internacion,
                key: "id_internacion",
            },
            onDelete: "CASCADE",
        },
        id_parte_medico: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: ParteMedico,
                key: "id_parte_medico",
            },
            onDelete: "CASCADE",
        },
        descripcion: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        estado: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "pendiente",
            validate: {
                isIn: [["pendiente", "realizada", "anulada"]],
            },
        },
        fecha_indicacion: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        fecha_realizacion: {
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
        motivo_anulacion: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        fecha_anulacion: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        id_usuario_anulacion: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        fecha_deshacer: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        id_usuario_deshacer: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: "IndicacionEnfermeria",
        tableName: "indicacion_enfermeria",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = IndicacionEnfermeria;
