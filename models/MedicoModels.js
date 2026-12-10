const {Model,DataTypes} = require("sequelize");
const sequelize = require("../config/db");
const Especializacion = require("./EspecializacionModels")



class Medico extends Model {};

Medico.init (
    {
        id_medico: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        id_especializacion: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: Especializacion,
                key: "id_especializacion",
            },
            onDelete: "RESTRICT",
        },
        nro_matricula:{
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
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
            defaultValue: true,
            allowNull: false,
        },

    },
    {
        sequelize,
        modelName: "Medico",
        tableName: "medico",
        freezeTableName: true,
        timestamps: false,
    }
)
module.exports = Medico;