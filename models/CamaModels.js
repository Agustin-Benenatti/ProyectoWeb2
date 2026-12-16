const {Model,DataTypes} = require("sequelize");
const sequelize = require("../config/db")
const Habitacion = require("./HabitacionModels");


class Cama extends Model {};

Cama.init (
    {
        id_cama: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_habitacion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Habitacion,
                key: "id_habitacion",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        numero_cama: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        higiene: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        id_usuario_higiene: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        fecha_higiene: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        modelName: "Cama",
        tableName: "cama",
        freezeTableName: true,
        timestamps: false,
        indexes: [
            {
                // Nombre estable compartido con config/dbConstraints: así sync
                // y la migración no crean dos UNIQUE sobre las mismas columnas.
                name: "uq_cama_habitacion_numero",
                unique: true,
                fields: ["id_habitacion", "numero_cama"],
            },
        ],
    }
)
module.exports = Cama;