const Habitacion = require('../models/HabitacionModels');
const Ala = require('../models/AlaModels');
const Cama = require('../models/CamaModels');
const Internacion = require('../models/InternacionModels');
const Admision = require('../models/AdmisionModels');
const Paciente = require('../models/PacienteModels');
const AsignacionCama = require('../models/AsignacionCamaModels');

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
                    attributes: ['id_cama', 'numero_cama', 'estado', 'higiene']
                }
            ],
            order: [['id_habitacion', 'ASC']]
        });

        // Paciente que ocupa cada cama en las internaciones activas.
        const internaciones = await Internacion.findAll({
            where: { estado: true },
            include: [
                {
                    model: Admision,
                    include: [{
                        model: Paciente,
                        attributes: ['id_paciente', 'nombre', 'apellido', 'dni'],
                    }],
                },
                {
                    model: AsignacionCama,
                    include: [{ model: Cama, attributes: ['id_cama'] }],
                },
            ],
        });

        const ocupantes = {};
        for (const internacion of internaciones) {
            const asignacion = (internacion.AsignacionCamas || [])[0];
            const paciente = internacion.Admision && internacion.Admision.Paciente;

            if (!asignacion || !paciente) continue;

            ocupantes[asignacion.id_cama] = {
                id_paciente: paciente.id_paciente,
                nombre: `${paciente.nombre} ${paciente.apellido}`,
                dni: paciente.dni,
                id_internacion: internacion.id_internacion,
            };
        }

        res.render('habitacion/lista', {
            mainClass: '',
            habitaciones,
            ocupantes,
            mensajeExito: req.query.mensajeExito || null,
        });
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