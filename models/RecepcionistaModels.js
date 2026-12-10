const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");


class Recepcionista extends Model {};

Recepcionista.init (
    {
        id_recepcionista: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        apellido: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        documento: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: { isEmail: true },
        },
        celular: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        sequelize,
        modelName: "Recepcionista",
        tableName: "recepcionista",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Recepcionista;
