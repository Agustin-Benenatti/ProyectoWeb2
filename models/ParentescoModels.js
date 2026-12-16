const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");

// Catálogo 3FN de parentescos (Madre, Padre, Abuela…): antecedente_familiar
// lo referencia por FK en lugar de repetir el texto.
class Parentesco extends Model {};

Parentesco.init(
    {
        id_parentesco: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        nombre: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
    },
    {
        sequelize,
        modelName: "Parentesco",
        tableName: "parentesco",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Parentesco;
