const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");

class Alergia extends Model {};

Alergia.init(
    {
        id_alergia: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        tipo: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                isIn: [["Medicamentosa", "Alimentaria", "Ambiental", "Otra"]],
            },
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        sequelize,
        modelName: "Alergia",
        tableName: "alergia",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Alergia;
