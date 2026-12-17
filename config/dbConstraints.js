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
  try {
    await sequelize.query(
      `ALTER TABLE \`${tabla}\` ADD CONSTRAINT \`${nombre}\` CHECK (${expresion})`
    );
    log(`CHECK ${nombre} agregado en ${tabla}`);
  } catch (error) {
    // MySQL rechaza CHECKs sobre columnas con acción referencial, etc.:
    // se avisa pero no se corta la preparación del resto de las reglas.
    log(`aviso: no se pudo aplicar CHECK ${nombre} en ${tabla} (${error.message})`);
  }
};

const eliminarCheck = async (tabla, nombre) => {
  if (!(await existeConstraint(tabla, nombre))) return;
  try {
    await sequelize.query(`ALTER TABLE \`${tabla}\` DROP CHECK \`${nombre}\``);
  } catch (error) {
    try {
      await sequelize.query(`ALTER TABLE \`${tabla}\` DROP CONSTRAINT \`${nombre}\``);
    } catch (error2) {
      log(`aviso: no se pudo eliminar CHECK ${nombre} de ${tabla} (${error2.message})`);
    }
  }
};

// Establece un CHECK si no existe. Si ya está, se respeta el de la base (los
// dominios son estables): así el arranque no reescribe nada ni imprime ruido.
const reemplazarCheck = async (tabla, nombre, expresion) => {
  if (await existeConstraint(tabla, nombre)) return;
  await agregarCheck(tabla, nombre, expresion);
};

const agregarUnico = async (tabla, nombre, columnas) => {
  try {
    if (await existeIndice(tabla, nombre)) return;
    if (await existeUnicoColumnas(tabla, columnas)) return;
    const lista = columnas.map((c) => `\`${c}\``).join(', ');
    await sequelize.query(`ALTER TABLE \`${tabla}\` ADD UNIQUE KEY \`${nombre}\` (${lista})`);
    log(`UNIQUE ${nombre} agregado en ${tabla}`);
  } catch (error) {
    // P. ej. datos duplicados previos: se avisa pero no se corta la preparación.
    log(`aviso: no se pudo agregar UNIQUE ${nombre} en ${tabla} (${error.message})`);
  }
};

// Elimina índices UNIQUE redundantes (dos UNIQUE sobre las mismas columnas):
// se conserva el nombrado como uq_* o, en su defecto, el primero.
const eliminarUnicosDuplicados = async () => {
  const [filas] = await sequelize.query(
    `SELECT TABLE_NAME, INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS cols
       FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND NON_UNIQUE = 0
        AND INDEX_NAME != 'PRIMARY'
      GROUP BY TABLE_NAME, INDEX_NAME`
  );
  const porColumnas = {};
  for (const f of filas) {
    const clave = `${f.TABLE_NAME}|${f.cols}`;
    (porColumnas[clave] = porColumnas[clave] || []).push(f.INDEX_NAME);
  }
  for (const [clave, nombres] of Object.entries(porColumnas)) {
    if (nombres.length <= 1) continue;
    const tabla = clave.split('|')[0];
    const conservar = nombres.find((n) => n.startsWith('uq_')) || nombres[0];
    for (const n of nombres) {
      if (n === conservar) continue;
      try {
        await sequelize.query(`ALTER TABLE \`${tabla}\` DROP INDEX \`${n}\``);
        log(`índice duplicado ${n} eliminado de ${tabla} (se conserva ${conservar})`);
      } catch (error) {
        log(`aviso: no se pudo eliminar el índice ${n} de ${tabla} (${error.message})`);
      }
    }
  }
};

// Cambia las reglas ON DELETE / ON UPDATE de una FK existente, conservando su nombre.
// Si no se pasa reglaUpdate, se conserva la actual.
const cambiarReglaFK = async (tabla, columna, reglaDelete, reglaUpdate = null) => {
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
    const update = reglaUpdate || fk.UPDATE_RULE;
    if (fk.DELETE_RULE === reglaDelete && fk.UPDATE_RULE === update) continue;

    await sequelize.query(`ALTER TABLE \`${tabla}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
    await sequelize.query(
      `ALTER TABLE \`${tabla}\`
         ADD CONSTRAINT \`${fk.CONSTRAINT_NAME}\`
         FOREIGN KEY (\`${columna}\`)
         REFERENCES \`${fk.REFERENCED_TABLE_NAME}\` (\`${fk.REFERENCED_COLUMN_NAME}\`)
         ON DELETE ${reglaDelete}
         ON UPDATE ${update}`
    );
    log(`FK ${tabla}.${columna} -> ON DELETE ${reglaDelete} ON UPDATE ${update}`);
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

  // 2) Tipos de datos: solo se corrige (y se avisa) si algo difiere de la norma.
  const corregirColumna = async (tabla, columna, coincide, ddl, mensaje) => {
    const columnas = await columnasDe(tabla);
    const col = columnas.find((c) => c.Field === columna);
    if (!col || coincide(col)) return;
    await sequelize
      .query(ddl)
      .then(() => log(mensaje))
      .catch((e) => log(`aviso: no se pudo corregir ${tabla}.${columna}: ${e.message}`));
  };

  await corregirColumna(
    'paciente', 'fecha_nacimiento',
    (c) => String(c.Type).toLowerCase() === 'date' && c.Null === 'NO',
    'ALTER TABLE paciente MODIFY fecha_nacimiento DATE NOT NULL',
    'paciente.fecha_nacimiento -> DATE');
  await corregirColumna(
    'cama', 'higiene',
    (c) => String(c.Type).toLowerCase() === 'tinyint(1)' && c.Null === 'NO',
    'ALTER TABLE cama MODIFY higiene TINYINT(1) NOT NULL DEFAULT 1',
    'cama.higiene -> NOT NULL');
  await corregirColumna(
    'tratamiento', 'descripcion',
    (c) => String(c.Type).toLowerCase().startsWith('varchar(255)') && c.Null === 'NO',
    'ALTER TABLE tratamiento MODIFY descripcion VARCHAR(255) NOT NULL',
    'tratamiento.descripcion -> NOT NULL');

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
  const [tablasHistorial] = await sequelize.query(
    `SELECT TABLE_NAME FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asignacion_cama_historial'`);
  if (tablasHistorial.length === 0) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS asignacion_cama_historial (
        id_historial INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        id_internacion INT NOT NULL,
        id_cama INT NOT NULL,
        fecha_desde DATETIME NOT NULL,
        fecha_hasta DATETIME NULL,
        motivo VARCHAR(255) NULL
      )`);
    log('tabla asignacion_cama_historial creada');
  }

  // 3.e Normalización 3FN: se eliminan atributos derivados o duplicados.
  // - indicacion_enfermeria.id_internacion se deriva de id_parte_medico.
  // - internacion.id_habitacion se deriva de la cama asignada.
  // - usuario.rol se deriva del vínculo de personal cargado.
  // - el email del profesional vive solo en usuario (evita duplicarlo).
  // MySQL no deja borrar una columna que participa en una FK:
  // primero se eliminan esas FK (la relación ahora se deriva por otro camino).
  const eliminarFKsDeColumna = async (tabla, columna) => {
    const [fks] = await sequelize.query(
      `SELECT k.CONSTRAINT_NAME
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
    for (const fk of fks) {
      await sequelize.query(`ALTER TABLE \`${tabla}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
    }
    return fks.length;
  };

  // Agrega una FK simple si todavía no existe (por nombre).
  const agregarFKSiFalta = async (tabla, columna, tablaRef, columnaRef, nombreFk) => {
    const [filas] = await sequelize.query(
      `SELECT COUNT(*) AS n
       FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE()
        AND TABLE_NAME = '${tabla}'
        AND CONSTRAINT_NAME = '${nombreFk}'`
    );
    if (Number(filas[0].n) > 0) return;
    await sequelize.query(
      `ALTER TABLE \`${tabla}\`
         ADD CONSTRAINT \`${nombreFk}\`
         FOREIGN KEY (\`${columna}\`) REFERENCES \`${tablaRef}\` (\`${columnaRef}\`)
         ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    log(`FK ${tabla}.${columna} -> ${tablaRef}.${columnaRef}`);
  };

  const eliminarColumnaSiExiste = async (tabla, columna) => {
    try {
      const columnas = await columnasDe(tabla);
      if (columnas.some((c) => c.Field === columna)) {
        await eliminarFKsDeColumna(tabla, columna);
        await sequelize.query(`ALTER TABLE \`${tabla}\` DROP COLUMN \`${columna}\``);
        log(`${tabla}.${columna} eliminada (3FN)`);
      }
    } catch (error) {
      log(`aviso: no se pudo eliminar ${tabla}.${columna} (${error.message})`);
    }
  };

  // El CHECK viejo referenciaba usuario.rol: hay que sacarlo antes que la columna.
  await eliminarCheck('usuario', 'chk_usuario_rol');

  await eliminarColumnaSiExiste('indicacion_enfermeria', 'id_internacion');
  await eliminarColumnaSiExiste('internacion', 'id_habitacion');
  await eliminarColumnaSiExiste('usuario', 'rol');
  await eliminarColumnaSiExiste('medico', 'email');
  await eliminarColumnaSiExiste('enfermero', 'email');
  await eliminarColumnaSiExiste('recepcionista', 'email');

  // 3.f Normalización 3FN de la ficha clínica: los textos repetidos
  // (medicamentos, parentescos, enfermedades/descripciones) se vuelcan a sus
  // catálogos y las columnas de texto se reemplazan por FK. Si la columna
  // vieja ya no existe (base nueva o ya migrada), no hace nada.
  const normalizarTextoACatalogo = async (tabla, columnaTexto, tablaCatalogo, columnaCatalogo, columnaFk) => {
    try {
      const columnas = await columnasDe(tabla);
      if (!columnas.some((c) => c.Field === columnaTexto)) return;

      // 1) Volar los valores distintos al catálogo (sin duplicar los existentes).
      await sequelize.query(`
        INSERT INTO \`${tablaCatalogo}\` (\`${columnaCatalogo}\`)
        SELECT DISTINCT t.\`${columnaTexto}\` FROM \`${tabla}\` t
        WHERE t.\`${columnaTexto}\` IS NOT NULL AND TRIM(t.\`${columnaTexto}\`) <> ''
          AND NOT EXISTS (
            SELECT 1 FROM \`${tablaCatalogo}\` c
            WHERE c.\`${columnaCatalogo}\` = t.\`${columnaTexto}\`
          )`);

      // 2) Agregar la columna FK si falta y completarla con el catálogo.
      if (!columnas.some((c) => c.Field === columnaFk)) {
        await sequelize.query(`ALTER TABLE \`${tabla}\` ADD COLUMN \`${columnaFk}\` INT NULL`);
      }
      await sequelize.query(`
        UPDATE \`${tabla}\` t
        JOIN \`${tablaCatalogo}\` c ON c.\`${columnaCatalogo}\` = t.\`${columnaTexto}\`
        SET t.\`${columnaFk}\` = c.id_${tablaCatalogo}
        WHERE t.\`${columnaFk}\` IS NULL`);

      // 3) FK + NOT NULL (solo si ya no quedan nulos).
      await agregarFKSiFalta(tabla, columnaFk, tablaCatalogo, `id_${tablaCatalogo}`,
        `fk_${tabla}_${columnaFk}`);
      const [[{ nulos }]] = await sequelize.query(
        `SELECT COUNT(*) AS nulos FROM \`${tabla}\` WHERE \`${columnaFk}\` IS NULL`);
      if (Number(nulos) === 0) {
        await sequelize.query(`ALTER TABLE \`${tabla}\` MODIFY \`${columnaFk}\` INT NOT NULL`);
      }

      // 4) Fuera la columna de texto (una sola fuente de verdad: el catálogo).
      await eliminarColumnaSiExiste(tabla, columnaTexto);
      log(`${tabla}.${columnaTexto} -> catálogo ${tablaCatalogo} (3FN)`);
    } catch (error) {
      log(`aviso: no se pudo normalizar ${tabla}.${columnaTexto} (${error.message})`);
    }
  };

  await normalizarTextoACatalogo('medicamento_paciente', 'nombre', 'medicamento', 'nombre', 'id_medicamento');
  await normalizarTextoACatalogo('antecedente_familiar', 'familiar', 'parentesco', 'nombre', 'id_parentesco');
  await normalizarTextoACatalogo('antecedente_familiar', 'enfermedad', 'diagnostico', 'descripcion', 'id_diagnostico');
  await normalizarTextoACatalogo('antecedente', 'descripcion', 'diagnostico', 'descripcion', 'id_diagnostico');
  await normalizarTextoACatalogo('contacto_emergencia', 'relacion', 'parentesco', 'nombre', 'id_parentesco');

  // 3.g Registro de quién da el alta médica (columna nueva en internacion).
  const columnasAlta = await columnasDe('internacion');
  if (!columnasAlta.some((c) => c.Field === 'id_usuario_alta')) {
    await sequelize.query('ALTER TABLE internacion ADD COLUMN id_usuario_alta INT NULL');
    log('internacion.id_usuario_alta agregada');
  }
  await agregarFKSiFalta('internacion', 'id_usuario_alta', 'usuario', 'id_usuario', 'fk_internacion_usuario_alta');

  // 3.h Limpieza de atributos derivados y tablas redundantes:
  // - cuidado_paciente.fecha no pertenece al catálogo (era fecha de carga).
  // - historial_medico era derivable de parte_medico ⨝ internacion ⨝ admision
  //   y nunca se leía: se elimina la tabla.
  await eliminarColumnaSiExiste('cuidado_paciente', 'fecha');
  try {
    const [tablasViejas] = await sequelize.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'historial_medico'`);
    if (tablasViejas.length > 0) {
      await sequelize.query('DROP TABLE IF EXISTS `historial_medico`');
      log('tabla historial_medico eliminada (derivada de parte_medico)');
    }
  } catch (error) {
    log(`aviso: no se pudo eliminar historial_medico (${error.message})`);
  }

  // Un usuario puede estar vinculado a un solo profesional (o ser admin sin vínculo).
  // OJO: los vínculos deben ser NO ACTION en ambas reglas — si el borrado fuera
  // SET NULL, borrar un profesional dejaría la cuenta sin vínculo y el rol
  // derivado sería 'admin'. Y MySQL solo admite CHECKs sobre columnas de FK
  // sin acciones referenciales que reescriban la columna (SET NULL/SET DEFAULT
  // en DELETE o CASCADE en UPDATE).
  await cambiarReglaFK('usuario', 'id_medico', 'NO ACTION', 'NO ACTION');
  await cambiarReglaFK('usuario', 'id_enfermero', 'NO ACTION', 'NO ACTION');
  await cambiarReglaFK('usuario', 'id_recepcionista', 'NO ACTION', 'NO ACTION');
  await agregarCheck('usuario', 'chk_usuario_vinculo',
    '((id_medico IS NOT NULL) + (id_enfermero IS NOT NULL) + (id_recepcionista IS NOT NULL)) <= 1');

  // 4) Restricciones UNIQUE.
  await agregarUnico('ala', 'uq_ala_nombre', ['nombre_ala']);
  await agregarUnico('habitacion', 'uq_habitacion_ala_nro', ['id_ala', 'nro_habitacion']);
  await agregarUnico('cama', 'uq_cama_habitacion_numero', ['id_habitacion', 'numero_cama']);
  // Claves naturales de los catálogos: sin esto, el mismo valor podría
  // repetirse (dos "Gripe" o dos "Madre") y dejaría de haber fuente única.
  await agregarUnico('diagnostico', 'uq_diagnostico_descripcion', ['descripcion']);
  await agregarUnico('tratamiento', 'uq_tratamiento_descripcion', ['descripcion']);
  await agregarUnico('motivo_internacion', 'uq_motivo_nombre', ['nombre_motivo']);
  await agregarUnico('obra_social', 'uq_obra_social_nombre', ['nombre']);
  await agregarUnico('especializacion', 'uq_especializacion_nombre', ['nombre_especializacion']);
  await agregarUnico('tipo_admision', 'uq_tipo_admision_nombre', ['nombre']);
  await agregarUnico('cuidado_paciente', 'uq_cuidado_descripcion', ['descripcion']);
  // Una internación tiene una sola cama actual (asignacion → cama → habitación).
  await agregarUnico('asignacion_cama', 'uq_asignacion_internacion', ['id_internacion']);
  await eliminarUnicosDuplicados();

  // 5) CHECK constraints.
  // Un paciente es NN si y solo si su DNI provisorio es NN-xxx: la marca y el
  // formato del documento nunca pueden contradecirse.
  await agregarCheck('paciente', 'chk_paciente_nn_dni',
    "(pacientenn = 1 AND dni LIKE 'NN-%') OR (pacientenn = 0 AND dni NOT LIKE 'NN-%')");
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
  await cambiarReglaFK('indicacion_enfermeria', 'id_parte_medico', 'RESTRICT');
  await cambiarReglaFK('parte_medico', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('estudio', 'id_internacion', 'RESTRICT');
  await cambiarReglaFK('paciente_alergia', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('antecedente', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('medicamento_paciente', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('antecedente_familiar', 'id_paciente', 'RESTRICT');
  await cambiarReglaFK('contacto_emergencia', 'id_paciente', 'RESTRICT');

  // Sin ruido: solo se imprimen cambios reales y avisos (ver log() arriba).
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
