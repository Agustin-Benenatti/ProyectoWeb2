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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al obtener las habitaciones' });
    }
};

const cargarAlas = () => Ala.findAll({ order: [['nombre_ala', 'ASC']] });

// Ocupantes de las camas de una internación activa. La habitación de la
// internación se deriva de su cama actual (asignacion_cama → cama), por lo
// que el filtro por habitación se aplica sobre la cama.
const cargarOcupantes = async (idHabitacion = null) => {
    const includeAsignacion = {
        model: AsignacionCama,
        include: [{ model: Cama, attributes: ['id_cama'] }],
    };
    if (idHabitacion) {
        includeAsignacion.required = true;
        includeAsignacion.include[0].where = { id_habitacion: idHabitacion };
        includeAsignacion.include[0].required = true;
    }

    const internaciones = await Internacion.findAll({
        where: { estado: true },
        include: [
            {
                model: Admision,
                include: [{ model: Paciente, attributes: ['id_paciente', 'nombre', 'apellido', 'dni'] }],
            },
            includeAsignacion,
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

// Una cama está ocupada si está marcada como tal o si tiene una asignación
// vigente (una AsignacionCama de una internación con estado=true).
const camaOcupada = async (cama) => {
    if (!cama.estado) return true;

    const asignacionActiva = await AsignacionCama.findOne({
        where: { id_cama: cama.id_cama },
        include: [{ model: Internacion, where: { estado: true }, required: true }],
    });
    return !!asignacionActiva;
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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al mostrar el formulario de habitación' });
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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al crear la habitación' });
    }
};

const mostrarFormularioEditar = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id, {
            include: [{ model: Cama, as: 'Camas' }],
        });

        if (!habitacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Habitación no encontrada' });

        const [alas, ocupantes] = await Promise.all([
            cargarAlas(),
            cargarOcupantes(habitacion.id_habitacion),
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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al mostrar la edición de la habitación' });
    }
};

const actualizarHabitacion = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Habitación no encontrada' });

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

        // Con internaciones registradas (activas o históricas) no se puede
        // renumerar la habitación ni moverla de ala: eso reescribiría qué
        // habitación figura en todas las historias clínicas del pasado.
        const cambiaUbicacion = nro !== habitacion.nro_habitacion || idAla !== habitacion.id_ala;
        if (cambiaUbicacion) {
            // Cuentan las internaciones cuya cama actual está en la habitación.
            const internacionesRegistradas = await Internacion.count({
                include: [{
                    model: AsignacionCama,
                    required: true,
                    include: [{ model: Cama, where: { id_habitacion: habitacion.id_habitacion }, required: true }],
                }],
                distinct: true,
            });
            if (internacionesRegistradas > 0) {
                return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('No se puede cambiar el número ni el ala de una habitación con internaciones registradas: modificaría el historial clínico.')}`);
            }
        }

        const existente = await Habitacion.findOne({
            where: { id_ala: idAla, nro_habitacion: nro },
        });
        if (existente && existente.id_habitacion !== habitacion.id_habitacion) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('Ya existe otra habitación con ese número en el ala.')}`);
        }

        if (!estado && habitacion.estado) {
            // La habitación de la internación se deriva de su cama actual.
            const internacionesActivas = await Internacion.count({
                where: { estado: true },
                include: [{
                    model: AsignacionCama,
                    required: true,
                    include: [{ model: Cama, where: { id_habitacion: habitacion.id_habitacion }, required: true }],
                }],
                distinct: true,
            });
            if (internacionesActivas > 0) {
                return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('No se puede desactivar una habitación con internación activa.')}`);
            }
        }

        await habitacion.update({ nro_habitacion: nro, id_ala: idAla, estado });

        res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?exito=${encodeURIComponent('Habitación actualizada.')}`);
    } catch (error) {
        console.error('Error al actualizar la habitación:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al actualizar la habitación' });
    }
};

const darBajaHabitacion = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Habitación no encontrada' });

        // La habitación de la internación se deriva de su cama actual.
        const internacionesActivas = await Internacion.count({
            where: { estado: true },
            include: [{
                model: AsignacionCama,
                required: true,
                include: [{ model: Cama, where: { id_habitacion: habitacion.id_habitacion }, required: true }],
            }],
            distinct: true,
        });
        if (internacionesActivas > 0) {
            return res.redirect(`/habitacion?mensajeError=${encodeURIComponent('No se puede dar de baja una habitación con internación activa.')}`);
        }

        await habitacion.update({ estado: false });
        res.redirect(`/habitacion?mensajeExito=${encodeURIComponent('Habitación dada de baja.')}`);
    } catch (error) {
        console.error('Error al dar de baja la habitación:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al dar de baja la habitación' });
    }
};

const crearCama = async (req, res) => {
    try {
        const habitacion = await Habitacion.findByPk(req.params.id);
        if (!habitacion) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Habitación no encontrada' });

        if (!habitacion.estado) {
            return res.redirect(`/habitacion/${habitacion.id_habitacion}/editar?error=${encodeURIComponent('No se puede agregar una cama a una habitación dada de baja. Activá la habitación primero.')}`);
        }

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
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al crear la cama' });
    }
};

const actualizarCama = async (req, res) => {
    try {
        const cama = await Cama.findByPk(req.params.idCama);
        if (!cama) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Cama no encontrada' });

        // Con un paciente asignado no se edita la cama: renumerarla cambiaría
        // el historial y marcarla como higienizada invalidaría el control de
        // infecciones de la internación en curso.
        if (await camaOcupada(cama)) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('No se puede modificar una cama ocupada: ni renumerarla ni cambiar su higiene hasta que se libere.')}`);
        }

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
        const cambios = { numero_cama: numero, higiene };

        // Se registra quién y cuándo dejó la cama higienizada.
        if (higiene) {
            cambios.id_usuario_higiene = req.usuario ? req.usuario.id_usuario : null;
            cambios.fecha_higiene = new Date();
        }

        await cama.update(cambios);

        res.redirect(`/habitacion/${cama.id_habitacion}/editar?exito=${encodeURIComponent('Cama actualizada.')}`);
    } catch (error) {
        console.error('Error al actualizar la cama:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al actualizar la cama' });
    }
};

const darBajaCama = async (req, res) => {
    try {
        const cama = await Cama.findByPk(req.params.idCama);
        if (!cama) return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Cama no encontrada' });

        if (await camaOcupada(cama)) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('No se puede eliminar una cama que está ocupada.')}`);
        }

        const historial = await AsignacionCama.count({ where: { id_cama: cama.id_cama } });
        if (historial > 0) {
            return res.redirect(`/habitacion/${cama.id_habitacion}/editar?error=${encodeURIComponent('No se puede eliminar una cama que tiene historial de internaciones.')}`);
        }

        await cama.destroy();
        res.redirect(`/habitacion/${cama.id_habitacion}/editar?exito=${encodeURIComponent('Cama eliminada.')}`);
    } catch (error) {
        console.error('Error al dar de baja la cama:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error al dar de baja la cama' });
    }
};

const higienizarCama = async (req, res) => {
    try {
        const { id_cama } = req.params;

        const cama = await Cama.findByPk(id_cama);
        if (!cama) {
            return res.status(404).render('errores/404', { mainClass: '', mensaje: 'Cama no encontrada' });
        }

        if (await camaOcupada(cama)) {
            return res.redirect(`/habitacion?mensajeError=${encodeURIComponent('No se puede higienizar una cama ocupada.')}`);
        }

        // Se registra qué usuario higienizó la cama y cuándo lo hizo.
        await cama.update({
            higiene: true,
            id_usuario_higiene: req.usuario ? req.usuario.id_usuario : null,
            fecha_higiene: new Date(),
        });

        const mensajeExito = encodeURIComponent('Cama higienizada correctamente');
        res.redirect(`/habitacion?mensajeExito=${mensajeExito}`);
    } catch (error) {
        console.error('Error al higienizar la cama:', error);
        res.status(500).render('errores/500', { mainClass: '', mensaje: 'Error interno del servidor' });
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