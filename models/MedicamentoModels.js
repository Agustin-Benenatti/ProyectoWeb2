const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");

// Catálogo 3FN de medicamentos: el nombre se guarda una sola vez acá y
// medicamento_paciente lo referencia por FK (evita "aspirina" / "Aspirina").
class Medicamento extends Model {};

Medicamento.init(
    {
        id_medicamento: {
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
        modelName: "Medicamento",
        tableName: "medicamento",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = Medicamento;
