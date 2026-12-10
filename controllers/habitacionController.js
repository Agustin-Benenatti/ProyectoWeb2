const Habitacion = require('../models/HabitacionModels');
const Ala = require('../models/AlaModels');
const Cama = require('../models/CamaModels');

const obtenerHabitaciones = async (req, res) => {
    try {
        const habitaciones = await Habitacion.findAll({
            include: [
                {
                    model: Ala,
                    as: 'Ala',
                    attributes: ['nombre_ala'] 
                },
                {
                    model: Cama,
                    as: 'Camas',
                    attributes: ['id_cama', 'estado', 'higiene']
                }
            ],
            order: [['id_habitacion', 'ASC']]
        });

        res.render('habitacion/lista', {Mainclass: '' ,habitaciones, mensajeExito: req.query.mensajeExito || null });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error al obtener las habitaciones');
    }
};

const higienizarCama = async (req, res) => {
    try {
        const { id_cama } = req.params;

        const cama = await Cama.findByPk(id_cama);
        if (!cama) {
            return res.status(404).send('Cama no encontrada');
        }

        await cama.update({ higiene: true });

        const mensajeExito = encodeURIComponent('Cama higienizada correctamente');
        res.redirect(`/habitacion?mensajeExito=${mensajeExito}`);
    } catch (error) {
        console.error('Error al higienizar la cama:', error);
        res.status(500).send('Error interno del servidor');
    }
};

module.exports = { 
    obtenerHabitaciones,
    higienizarCama
};