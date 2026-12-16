const {Model,DataTypes} = require("sequelize");
const sequelize = require("../config/db")
const Internacion = require("./InternacionModels");
const Medico = require("./MedicoModels");
const Tratamiento = require("./TratamientoModels");
const Diagnostico = require("./DiagnosticoModels");

class ParteMedico extends Model {};

ParteMedico.init (
    {
        id_parte_medico: {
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
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        id_medico: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Medico,
                key: "id_medico",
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
        id_tratamiento:{
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Tratamiento,
                key: "id_tratamiento",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        fecha: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        estado: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "activa",
            validate: {
                isIn: [["activa", "anulada"]],
            },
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
      
    },
    {
        sequelize,
        modelName: "Parte_Medico",
        tableName: "parte_medico",
        freezeTableName: true,
        timestamps: false,
    }
)
module.exports = ParteMedico;