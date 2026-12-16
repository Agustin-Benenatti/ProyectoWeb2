const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");


class ObraSocial extends Model {}

ObraSocial.init(
    {
        id_obra_social: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
    },
    {
        sequelize,
        modelName: "ObraSocial",
        tableName: "obra_social",
        freezeTableName: true,
        timestamps: false,
    }
);

module.exports = ObraSocial;