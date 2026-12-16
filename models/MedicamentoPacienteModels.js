const {Model, DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels");
const Enfermero = require("./EnfermeroModels");
const Medicamento = require("./MedicamentoModels");

class MedicamentoPaciente extends Model {};

MedicamentoPaciente.init(
    {
        id_medicamento_paciente: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_paciente: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Paciente,
                key: "id_paciente",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        id_medicamento: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Medicamento,
                key: "id_medicamento",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        // 3FN: el nombre vive en el catálogo `medicamento` (id_medicamento).
        // El getter lo expone para que las vistas sigan leyendo `nombre`.
        nombre: {
            type: DataTypes.VIRTUAL,
            get() {
                return this.Medicamento ? this.Medicamento.nombre : "";
            },
        },
        dosis: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        frecuencia: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        fecha_inicio: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        fecha_fin: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        id_enfermero: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: Enfermero,
                key: "id_enfermero",
            },
            onDelete: "SET NULL",
            onUpdate: "NO ACTION",
        },
        estado: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        fecha_registro: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        sequelize,
        modelName: "MedicamentoPaciente",
        tableName: "medicamento_paciente",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = MedicamentoPaciente;
