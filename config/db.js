const {Sequelize} = require("sequelize");
const credenciales = require("./credenciales");

const sequelize = new Sequelize(
    credenciales.database,
    credenciales.username,
    credenciales.password,
    {
        host: credenciales.host,
        dialect: credenciales.dialect,
        port: credenciales.port,
        // No se imprime cada consulta SQL al arrancar. Para verlas en un
        // diagnóstico: DB_DEBUG=1 npm start
        logging: process.env.DB_DEBUG ? console.log : false,
    }
);

module.exports = sequelize;