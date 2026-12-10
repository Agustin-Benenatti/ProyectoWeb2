const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");

class TipoEstudio extends Model {};

TipoEstudio.init(
    {
        id_tipo_estudio: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        sequelize,
        modelName: "TipoEstudio",
        tableName: "tipo_estudio",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = TipoEstudio;
