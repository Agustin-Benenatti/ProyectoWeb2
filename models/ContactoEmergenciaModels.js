const {Model,DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Paciente = require("./PacienteModels")
const Parentesco = require("./ParentescoModels");


class ContactoEmergencia extends Model {}

ContactoEmergencia.init(
    {
        id_contacto: {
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
        nombre_contacto: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        telefono: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        id_parentesco: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Parentesco,
                key: "id_parentesco",
            },
            onDelete: "RESTRICT",
            onUpdate: "NO ACTION",
        },
        // 3FN: la relación (Madre, Padre, Cónyuge…) vive en el catálogo
        // `parentesco`. El getter la expone para que las vistas sigan leyendo
        // `relacion`.
        relacion: {
            type: DataTypes.VIRTUAL,
            get() {
                return this.Parentesco ? this.Parentesco.nombre : "";
            },
        },
    },
    {
        sequelize,
        modelName:"ContactoEmergencia",
        tableName:"contacto_emergencia",
        freezeTableName: true,
        timestamps: false,
    }
)

module.exports = ContactoEmergencia;
