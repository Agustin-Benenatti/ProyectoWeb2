const {Model,DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Internacion = require("./InternacionModels");
const Cama = require("./CamaModels");


class AsignacionCama extends Model {}

AsignacionCama.init (
    {
        id_asignacion: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_internacion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Internacion,
                key: "id_internacion"
            },
            onDelete: "CASCADE",
            onUpdate: "NO ACTION",
        },
        id_cama: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Cama,
                key: "id_cama",
            },
            onDelete: "CASCADE",
            onUpdate: "NO ACTION",

        },

    },
    {
        sequelize,
        modelName: "AsignacionCama",
        tableName: "asignacion_cama",
        freezeTableName: true,
        timestamps: false,
        indexes: [
            // Una internación tiene una sola cama actual: las vistas y la
            // habitación derivada (asignacion → cama → habitación) asumen [0].
            // Nombre estable compartido con config/dbConstraints.
            { name: "uq_asignacion_internacion", unique: true, fields: ["id_internacion"] },
        ],
    }
)
module.exports = AsignacionCama;