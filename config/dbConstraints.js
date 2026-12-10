const sequelize = require('./db');

const log = (mensaje) => console.log(`[integridad] ${mensaje}`);

const existeConstraint = async (tabla, nombre) => {
  const [filas] = await sequelize.query(
    `SELECT COUNT(*) AS n
       FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND CONSTRAINT_NAME = ?`,
    { replacements: [tabla, nombre] }
  );
  return Number(filas[0].n) > 0;
};

const existeIndice = async (tabla, nombre) => {
  const [filas] = await sequelize.query(
    `SELECT COUNT(*) AS n
       FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
        AND INDEX_NAME = ?`,
    { replacements: [tabla, nombre] }
  );
  return Number(filas[0].n) > 0;
};

const columnasDe = async (tabla) => {
  const [filas] = await sequelize.query(`SHOW COLUMNS FROM \`${tabla}\``);
  return filas;
};

const existeUnicoColumnas = async (tabla, columnas) => {
  const [filas] = await sequelize.query(
    `SELECT INDEX_NAME
       FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
      GROUP BY INDEX_NAME
     HAVING MIN(NON_UNIQUE) = 0
        AND GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) = ?`,
    { replacements: [tabla, columnas.join(',')] }
  );
  return filas.length > 0;
};

const agregarCheck = async (tabla, nombre, expresion) => {
  if (await existeConstraint(tabla, nombre)) return;
  await sequelize.query(
    `ALTER TABLE \`${tabla}\` ADD CONSTRAINT \`${nombre}\` CHECK (${expresion})`
  );
  log(`CHECK ${nombre} agregado en ${tabla}`);
};

const eliminarCheck = async (tabla, nombre) => {
  if (!(await existeConstraint(tabla, nombre))) return;
  try {
    await sequelize.query(`ALTER TABLE \`${tabla}\` DROP CHECK \`${nombre}\``);
  } catch (error) {
    await sequelize.query(`ALTER TABLE \`${tabla}\` DROP CONSTRAINT \`${nombre}\``);
  }
};

const reemplazarCheck = async (tabla, nombre, expresion) => {
  await eliminarCheck(tabla, nombre);
  await agregarCheck(tabla, nombre, expresion);
};

const agregarUnico = async (tabla, nombre, columnas) => {
  if (await existeIndice(tabla, nombre)) return;
  if (await existeUnicoColumnas(tabla, columnas)) return;
  const lista = columnas.map((c) => `\`${c}\``).join(', ');
  await sequelize.query(`ALTER TABLE \`${tabla}\` ADD UNIQUE KEY \`${nombre}\` (${lista})`);
  log(`UNIQUE ${nombre} agregado en ${tabla}`);
};

// Cambia la regla ON DELETE de una FK existente, conservando su nombre y ON UPDATE.
const cambiarReglaFK = async (tabla, columna, regla) => {
  const [fks] = await sequelize.query(
    `SELECT k.CONSTRAINT_NAME, k.REFERENCED_TABLE_NAME, k.REFERENCED_COLUMN_NAME,
            r.UPDATE_RULE, r.DELETE_RULE
       FROM information_schema.KEY_COLUMN_USAGE k
       JOIN information_schema.REFERENTIAL_CONSTRAINTS r
         ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
        AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
      WHERE k.TABLE_SCHEMA = DATABASE()
        AND k.TABLE_NAME = ?
        AND k.COLUMN_NAME = ?
        AND k.REFERENCED_TABLE_NAME IS NOT NULL`,
    { replacements: [tabla, columna] }
  );

  if (fks.length === 0) return;

  for (const fk of fks) {
    if (fk.DELETE_RULE === regla) continue;

    await sequelize.query(`ALTER TABLE \`${tabla}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
    await sequelize.query(
      `ALTER TABLE \`${tabla}\`
         ADD CONSTRAINT \`${fk.CONSTRAINT_NAME}\`
         FOREIGN KEY (\`${columna}\`)
         REFERENCES \`${fk.REFERENCED_TABLE_NAME}\` (\`${fk.REFERENCED_COLUMN_NAME}\`)
         ON DELETE ${regla}
         ON UPDATE ${fk.UPDATE_RULE}`
    );
    log(`FK ${tabla}.${columna} -> ON DELETE ${regla}`);
  }
};

const aplicarIntegridad = async () => {
  // 1) Normalizar datos que podrían violar las restricciones nuevas.
  await sequelize.query('UPDATE cama SET higiene = 1 WHERE higiene IS NULL');
  await sequelize.query("UPDATE tratamiento SET descripcion = '' WHERE descripcion IS NULL");
  await sequelize.query('UPDATE evaluacion_enfermeria SET frecuencia_cardiaca = NULL WHERE frecuencia_cardiaca < 0');
  await sequelize.query('UPDATE evaluacion_enfermeria SET frecuencia_respiratoria = NULL WHERE frecuencia_respiratoria < 0');
  await sequelize.query('UPDATE evaluacion_enfermeria SET temperatura = NULL WHERE temperatura <= 0');
  await sequelize.query(
    'UPDATE internacion SET fecha_salida = fecha_ingreso WHERE fecha_salida IS NOT NULL AND fecha_salida < fecha_ingreso'
  );

  // 2) Tipos de datos.
  await sequelize
    .query('ALTER TABLE paciente MODIFY fecha_nacimiento DATE NOT NULL')
    .then(() => log('paciente.fecha_nacimiento -> DATE'))
    .catch((e) => log(`No se pudo cambiar fecha_nacimiento: ${e.message}`));

  await sequelize
    .query('ALTER TABLE cama MODIFY higiene TINYINT(1) NOT NULL DEFAULT 1')
    .then(() => log('cama.higiene -> NOT NULL'))
    .catch((e) => log(`No se pudo cambiar cama.higiene: ${e.message}`));

  await sequelize
    .query('ALTER TABLE tratamiento MODIFY descripcion VARCHAR(255) NOT NULL')
    .then(() => log('tratamiento.descripcion -> NOT NULL'))
    .catch((e) => log(`No se pudo cambiar tratamiento.descripcion: ${e.message}`));

  // 3) Columna para cancelación de internación.
  const columnasInternacion = await columnasDe('internacion');
  if (!columnasInternacion.some((c) => c.Field === 'motivo_cancelacion')) {
    await sequelize.query('ALTER TABLE internacion ADD COLUMN motivo_cancelacion VARCHAR(255) NULL');
    log('internacion.motivo_cancelacion agregada');
  }

  // 3.b Estado de anulación de partes médicos.
  const columnasParte = await columnasDe('parte_medico');
  if (!columnasParte.some((c) => c.Field === 'estado')) {
    await sequelize.query("ALTER TABLE parte_medico ADD COLUMN estado VARCHAR(255) NOT NULL DEFAULT 'activa'");
    log('parte_medico.estado agregada');
  }

  // 3.c Trazabilidad de anulaciones, ediciones y acciones clínicas.
  const agregarColumnaSiFalta = async (tabla, definicion) => {
    const columnas = await columnasDe(tabla);
    const nombre = definicion.trim().split(/\s+/)[0];
    if (!columnas.some((c) => c.Field === nombre)) {
      await sequelize.query(`ALTER TABLE \`${tabla}\` ADD COLUMN ${definicion}`);
      log(`${tabla}.${nombre} agregada`);
    }
  };

  // Versión de sesión para poder revocar tokens (logout / cambio de password).
  await agregarColumnaSiFalta('usuario', 'session_version INT NOT NULL DEFAULT 0');

  // Quién y cuándo anuló órdenes clínicas.
  await agregarColumnaSiFalta('estudio', 'motivo_anulacion VARCHAR(255) NULL');
  await agregarColumnaSiFalta('estudio', 'fecha_anulacion DATETIME NULL');
  await agregarColumnaSiFalta('estudio', 'id_usuario_anulacion INT NULL');
  await agregarColumnaSiFalta('parte_medico', 'motivo_anulacion VARCHAR(255) NULL');
  await agregarColumnaSiFalta('parte_medico', 'fecha_anulacion DATETIME NULL');
  await agregarColumnaSiFalta('parte_medico', 'id_usuario_anulacion INT NULL');
  await agregarColumnaSiFalta('indicacion_enfermeria', 'motivo_anulacion VARCHAR(255) NULL');
  await agregarColumnaSiFalta('indicacion_enfermeria', 'fecha_anulacion DATETIME NULL');
  await agregarColumnaSiFalta('indicacion_enfermeria', 'id_usuario_anulacion INT NULL');

  // Deshacer la realización de una indicación sin borrar la evidencia original.
  await agregarColumnaSiFalta('indicacion_enfermeria', 'fecha_deshacer DATETIME NULL');
  await agregarColumnaSiFalta('indicacion_enfermeria', 'id_usuario_deshacer INT NULL');

  // Quién editó una evaluación de enfermería y quién higienizó una cama.
  await agregarColumnaSiFalta('evaluacion_enfermeria', 'id_usuario_edicion INT NULL');
  await agregarColumnaSiFalta('evaluacion_enfermeria', 'id_usuario_anulacion INT NULL');
  await agregarColumnaSiFalta('cama', 'id_usuario_higiene INT NULL');
  await agregarColumnaSiFalta('cama', 'fecha_higiene DATETIME NULL');

  // 3.d Historial de camas (auditoría: por dónde pasó el paciente).
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS asignacion_cama_historial (
      id_historial INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      id_internacion INT NOT NULL,
      id_cama INT NOT NULL,
      fecha_desde DATETIME NOT NULL,
      fecha_hasta DATETIME NULL,
      motivo VARCHAR(255) NULL
    )`);
  log('tabla asignacion_cama_historial lista');

  // 4) Restricciones UNIQUE.
  await agregarUnico('ala', 'uq_ala_nombre', ['nombre_ala']);
  await agregarUnico('habitacion', 'uq_habitacion_ala_nro', ['id_ala', 'nro_habitacion']);
  await agregarUnico('cama', 'uq_cama_habitacion_numero', ['id_habitacion', 'numero_cama']);

  // 5) CHECK constraints.
  await agregarCheck('usuario', 'chk_usuario_rol',
    "rol IN ('admin', 'medico', 'enfermero', 'recepcionista')");
  await reemplazarCheck('estudio', 'chk_estudio_estado',
    "estado IN ('solicitado', 'realizado', 'anulado')");
  await reemplazarCheck('indicacion_enfermeria', 'chk_indicacion_estado',
    "estado IN ('pendiente', 'realizada', 'anulada')");
  await agregarCheck('parte_medico', 'chk_parte_estado',
    "estado IN ('activa', 'anulada')");
  await agregarCheck('antecedente', 'chk_antecedente_tipo',
    "tipo IN ('Enfermedad', 'Cirugía', 'Otro')");
  await agregarCheck('evaluacion_enfermeria', 'chk_evaluacion_estado',
    "estado IN ('activa', 'anulada')");
  await agregarCheck('cama', 'chk_cama_numero',
    'numero_cama IN (1, 2)');
  await agregarCheck('paciente', 'chk_paciente_peso',
    'peso IS NULL OR peso > 0');
  await agregarCheck('paciente', 'chk_paciente_altura',
    'altura IS NULL OR altura > 0');
  await agregarCheck('evaluacion_enfermeria', 'chk_evaluacion_fc',
    'frecuencia_cardiaca IS NULL OR frecuencia_cardiaca >= 0');
  await agregarCheck('evaluacion_enfermeria', 'chk_evaluacion_fr',
    'frecuencia_respiratoria IS NULL OR frecuencia_respiratoria >= 0');
  await agregarCheck('evaluacion_enfermeria', 'chk_evaluacion_temp',
    'temperatura IS NULL OR (temperatura > 0 AND temperatura <= 50)');
  await agregarCheck('internacion', 'chk_internacion_fechas',
    'fecha_salida IS NULL OR fecha_salida >= fecha_ingreso');

  // 6) Reglas de borrado de catálogos (evitar que borrar un catálogo borre historia clínica).
  await cambiarReglaFK('paciente', 'id_obra_social', 'SET NULL');
  await cambiarReglaFK('internacion', 'id_habitacion', 'RESTRICT');
  await cambiarReglaFK('internacion', 'id_motivo_internacion', 'RESTRICT');
  await cambiarReglaFK('habitacion', 'id_ala', 'RESTRICT');
  await cambiarReglaFK('cama', 'id_habitacion', 'RESTRICT');
  await cambiarReglaFK('medico', 'id_especializacion', 'RESTRICT');
  await cambiarReglaFK('parte_medico', 'id_medico', 'RESTRICT');
  await cambiarReglaFK('parte_medico', 'id_diagnostico', 'RESTRICT');
  await cambiarReglaFK('parte_medico', 'id_tratamiento', 'RESTRICT');
  await cambiarReglaFK('evaluacion_enfermeria', 'id_cuidado_paciente', 'RESTRICT');
  await cambiarReglaFK('estudio', 'id_tipo_estudio', 'RESTRICT');
  await cambiarReglaFK('estudio', 'id_medico', 'RESTRICT');
  await cambiarReglaFK('paciente_alergia', 'id_alergia', 'RESTRICT');

  // 6.b Historia clínica protegida: nada se borra en cascada desde personas
  // ni desde admisiones/internaciones (la fusión NN mueve las filas antes de
  // borrar al NN, así que estas reglas no la afectan).
  await cambiarReglaFK('admision', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('internacion', 'id_admision', 'RESTRICT');
  await cambiarReglaFK('evaluacion_enfermeria', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('evaluacion_enfermeria', 'id_enfermero', 'RESTRICT');
  await cambiarReglaFK('indicacion_enfermeria', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('indicacion_enfermeria', 'id_parte_medico', 'RESTRICT');
  await cambiarReglaFK('parte_medico', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('estudio', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('historial_medico', 'id_medico', 'RESTRICT');
  await cambiarReglaFK('paciente_alergia', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('antecedente', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('medicamento_paciente', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('antecedente_familiar', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('contacto_emergencia', 'id_paciente', 'RESTRICT');

  log('Integridad aplicada.');
};

if (require.main === module) {
  aplicarIntegridad()
    .then(() => sequelize.close())
    .catch((error) => {
      console.error('Error al aplicar integridad:', error);
      sequelize.close().finally(() => process.exit(1));
    });
}

module.exports = aplicarIntegridad;
