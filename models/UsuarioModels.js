const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Medico = require("./MedicoModels");
const Enfermero = require("./EnfermeroModels");
const Recepcionista = require("./RecepcionistaModels");

class Usuario extends Model {};

Usuario.init (
    {
        id_usuario: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: { isEmail: true },
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        rol: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isIn: [["admin", "medico", "enfermero", "recepcionista"]],
            },
        },
        debe_cambiar_password: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        id_medico: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Medico,
                key: "id_medico",
            },
            onDelete: "SET NULL",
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
        id_recepcionista: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Recepcionista,
                key: "id_recepcionista",
            },
            onDelete: "SET NULL",
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        session_version: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        sequelize,
        modelName: "Usuario",
        tableName: "usuario",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Usuario;
