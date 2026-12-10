const Habitacion = require('../models/HabitacionModels');
const Ala = require('../models/AlaModels');
const Cama = require('../models/CamaModels');
const Internacion = require('../models/InternacionModels');
const Admision = require('../models/AdmisionModels');
const Paciente = require('../models/PacienteModels');
const AsignacionCama = require('../models/AsignacionCamaModels');
const sequelize = require('../config/db');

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
            mensajeError: req.query.mensajeError || null,
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error al obtener las habitaciones');
    }
};

const cargarAlas = () => Ala.findAll({ order: [['nombre_ala', 'ASC']] });

const cargarOcupantes = async (where = {}) => {
    const internaciones = await Internacion.findAll({
        where: { estado: true, ...where },
        include: [
            {
                model: Admision,
                include: [{ model: Paciente, attributes: ['id_paciente', 'nombre', 'apellido', 'dni'] }],
            },
            { model: AsignacionCama, include: [{ model: Cama, attributes: ['id_cama'] }] },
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
    return ocupantes;
};

const mostrarFormularioNueva = async (req, res) => {
    try {
        const alas = await cargarAlas();
        res.render('habitacion/nueva', {
            mainClass: '',
            alas,
            valores: {},
            error: null,
        });
    } catch (error) {
        console.error('Error al mostrar el formulario de habitación:', error);
        res.status(500).send('Error al mostrar el formulario de habitación');
    }
};

const crearHabitacion = async (req, res) => {
    const alas = await cargarAlas();
    const valores = req.body;

    try {
        const nro = parseInt(req.body.nro_habitacion, 10);
        const idAla = parseInt(req.body.id_ala, 10);
        const cantidad = parseInt(req.body.cantidad_camas, 10);

        const renderError = (error, status = 400) =>
            res.status(status).render('habitacion/nueva', {
                mainClass: '',
                alas,
                valores,
                error,
            });

        if (!Number.isInteger(nro) || nro <= 0) {
            return renderError('El número de habitación debe ser un entero mayor a 0.');
        }

        const ala = await Ala.findByPk(idAla);
        if (!ala) return renderError('Seleccioná un ala válida.');

        if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > 2) {
            return renderError('La cantidad de camas debe ser 0, 1 o 2.');
        }

        const existente = await Habitacion.findOne({
            where: { id_ala: idAla, nro_habitacion: nro },
        });
        if (existente) {
            return renderError('Ya existe una habitación con ese número en el ala seleccionada.');
        }

        await sequelize.transaction(async (transaction) => {
            const habitacion = await Habitacion.create(
                { id_ala: idAla, nro_habitacion: nro, estado: true },
                { transaction }
            );

            const camas = [];
            for (let numero = 1; numero <= cantidad; numero++) {
                camas.push({
                    id_habitacion: habitacion.id_habitacion,
                    numero_cama: numero,
                    estado: true,
                    higiene: true,
                });
            }

            if (camas.length > 0) {
                await Cama.bulkCreate(camas, { transaction });
            }
        });

        res.redirect(`/habitacion?mensajeExito=${encodeURIComponent('Habitación creada correctamente.')}`);
    } catch (error) {
        console.error('Error al crear la habitación:', error);
        res.status(500).send('Error al crear la habitación');
    }
};

const mostrarFormularioEditar = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id, {
            include: [{ model: Cama, as: 'Camas' }],
        });

        if (!habitacion) return res.status(404).send('Habitación no encontrada');

        const [alas, ocupantes] = await Promise.all([
            cargarAlas(),
            cargarOcupantes({ id_habitacion: habitacion.id_habitacion }),
        ]);

        res.render('habitacion/editar', {
            mainClass: '',
            habitacion,
            alas,
            ocupantes,
            error: null,
            mensajeExito: req.query.exito || null,
            mensajeError: req.query.error || null,
        });
    } catch (error) {
        console.error('Error al mostrar la edición de la habitación:', error);
        res.status(500).send('Error al mostrar la edición de la habitación');
    }
};

const actualizarHabitacion = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).send('Habitación no encontrada');

        const nro = parseInt(req.body.nro_habitacion, 10);
        const idAla = parseInt(req.body.id_ala, 10);
        const estado = req.body.estado === '1' || req.body.estado === 'true';

        if (!Number.isInteger(nro) || nro <= 0) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('El número de habitación es inválido.')}`);
        }

        const ala = await Ala.findByPk(idAla);
        if (!ala) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('El ala seleccionada no existe.')}`);
        }

        const existente = await Habitacion.findOne({
            where: { id_ala: idAla, nro_habitacion: nro },
        });
        if (existente && existente.id_habitacion !== habitacion.id_habitacion) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('Ya existe otra habitación con ese número en el ala.')}`);
        }

        if (!estado && habitacion.estado) {
            const activa = await Internacion.findOne({
                where: { id_habitacion: habitacion.id_habitacion, estado: true },
            });
            if (activa) {
                return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('No se puede desactivar una habitación con internación activa.')}`);
            }
        }

        await habitacion.update({ nro_habitacion: nro, id_ala: idAla, estado });

        res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?exito=${encodeURIComponent('Habitación actualizada.')}`);
    } catch (error) {
        console.error('Error al actualizar la habitación:', error);
        res.status(500).send('Error al actualizar la habitación');
    }
};

const darBajaHabitacion = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).send('Habitación no encontrada');

        const activa = await Internacion.findOne({
            where: { id_habitacion: habitacion.id_habitacion, estado: true },
        });
        if (activa) {
            return res.redirect(`/habitacion?mensajeError=${encodeURIComponent('No se puede dar de baja una habitación con internación activa.')}`);
        }

        await habitacion.update({ estado: false });
        res.redirect(`/habitacion?mensajeExito=${encodeURIComponent('Habitación dada de baja.')}`);
    } catch (error) {
        console.error('Error al dar de baja la habitación:', error);
        res.status(500).send('Error al dar de baja la habitación');
    }
};

const crearCama = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).send('Habitación no encontrada');

        const numero = parseInt(req.body.numero_cama, 10);
        if (![1, 2].includes(numero)) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('El número de cama debe ser 1 o 2.')}`);
        }

        const totalCamas = await Cama.count({ where: { id_habitacion: habitacion.id_habitacion } });
        if (totalCamas >= 2) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('La habitación ya tiene 2 camas.')}`);
        }

        const existente = await Cama.findOne({
            where: { id_habitacion: habitacion.id_habitacion, numero_cama: numero },
        });
        if (existente) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('Ya existe una cama con ese número en la habitación.')}`);
        }

        await Cama.create({
            id_habitacion: habitacion.id_habitacion,
            numero_cama: numero,
            estado: true,
            higiene: true,
        });

        res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?exito=${encodeURIComponent('Cama agregada.')}`);
    } catch (error) {
        console.error('Error al crear la cama:', error);
        res.status(500).send('Error al crear la cama');
    }
};

const actualizarCama = async (req, res) => {
    try {
        const cama = await Cama.findByPk(req.params.idCama);
        if (!cama) return res.status(404).send('Cama no encontrada');

        const numero = parseInt(req.body.numero_cama, 10);
        if (![1, 2].includes(numero)) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('El número de cama debe ser 1 o 2.')}`);
        }

        const existente = await Cama.findOne({
            where: { id_habitacion: cama.id_habitacion, numero_cama: numero },
        });
        if (existente && existente.id_cama !== cama.id_cama) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('Ya existe otra cama con ese número.')}`);
        }

        const higiene = req.body.higiene === '1' || req.body.higiene === 'true';
        await cama.update({ numero_cama: numero, higiene });

        res.redirect(`/habitacion/${cama.id_habitacion}/editar?exito=${encodeURIComponent('Cama actualizada.')}`);
    } catch (error) {
        console.error('Error al actualizar la cama:', error);
        res.status(500).send('Error al actualizar la cama');
    }
};

const darBajaCama = async (req, res) => {
    try {
        const cama = await Cama.findByPk(req.params.idCama);
        if (!cama) return res.status(404).send('Cama no encontrada');

        const historial = await AsignacionCama.count({ where: { id_cama: cama.id_cama } });
        if (historial > 0 || !cama.estado) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('No se puede eliminar una cama con historial de internaciones.')}`);
        }

        await cama.destroy();
        res.redirect(`/habitacion/${cama.id_habitacion}/editar?exito=${encodeURIComponent('Cama eliminada.')}`);
    } catch (error) {
        console.error('Error al dar de baja la cama:', error);
        res.status(500).send('Error al dar de baja la cama');
    }
};

const higienizarCama = async (req, res) => {
    try {
        const { id_cama } = req.params;

        const cama = await Cama.findByPk(id_cama);
        if (!cama) {
            return res.status(404).send('Cama no encontrada');
        }

        if (!cama.estado) {
            return res.redirect(`/habitacion?mensajeError=${encodeURIComponent('No se puede higienizar una cama ocupada.')}`);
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
    higienizarCama,
    mostrarFormularioNueva,
    crearHabitacion,
    mostrarFormularioEditar,
    actualizarHabitacion,
    darBajaHabitacion,
    crearCama,
    actualizarCama,
    darBajaCama,
};