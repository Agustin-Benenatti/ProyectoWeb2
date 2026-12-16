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
            // NO ACTION: con SET NULL, borrar un profesional dejaría la cuenta
            // sin vínculo y el rol derivado sería 'admin'.
            onDelete: "NO ACTION",
            onUpdate: "NO ACTION",
        },
        id_enfermero: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Enfermero,
                key: "id_enfermero",
            },
            onDelete: "NO ACTION",
            onUpdate: "NO ACTION",
        },
        id_recepcionista: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Recepcionista,
                key: "id_recepcionista",
            },
            onDelete: "NO ACTION",
            onUpdate: "NO ACTION",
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
        // 3FN: el rol no se guarda (depende del vínculo de personal cargado);
        // se deriva: sin vínculo = admin.
        rol: {
            type: DataTypes.VIRTUAL,
            get() {
                if (this.id_medico) return 'medico';
                if (this.id_enfermero) return 'enfermero';
                if (this.id_recepcionista) return 'recepcionista';
                return 'admin';
            },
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
