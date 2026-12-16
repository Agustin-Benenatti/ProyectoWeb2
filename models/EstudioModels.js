const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Internacion = require("./InternacionModels");
const TipoEstudio = require("./TipoEstudioModels");
const Medico = require("./MedicoModels");

class Estudio extends Model {};

Estudio.init(
    {
        id_estudio: {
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
        id_tipo_estudio: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: TipoEstudio,
                key: "id_tipo_estudio",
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
        descripcion: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        resultado: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        estado: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: "solicitado",
            validate: {
                isIn: [["solicitado", "realizado", "anulado"]],
            },
        },
        fecha_solicitud: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        fecha_resultado: {
            type: DataTypes.DATE,
            allowNull: true,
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
        modelName: "Estudio",
        tableName: "estudio",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Estudio;
