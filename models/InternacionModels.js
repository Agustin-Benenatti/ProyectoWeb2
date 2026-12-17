const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db")
const Habitacion = require("./HabitacionModels");
const MotivoInternacion = require("./MotivoInternacionModels");
const Admision = require("./AdmisionModels");
const Usuario = require("./UsuarioModels");

class Internacion extends Model {};

Internacion.init (
    {
        id_internacion: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_admision: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Admision,
                key: "id_admision",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        id_motivo_internacion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: MotivoInternacion,
                key:"id_motivo_internacion",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        fecha_ingreso: {
            type: DataTypes.DATE,
            allowNull:false,
        },
        fecha_salida: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        indicaciones_alta: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        receta_alta: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        seguimiento_alta: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        motivo_cancelacion: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        // Quién dio el alta médica (usuario: médico o administrador).
        id_usuario_alta: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Usuario,
                key: "id_usuario",
            },
            onDelete: "NO ACTION",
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
        modelName: "Internacion",
        tableName: "internacion",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Internacion;