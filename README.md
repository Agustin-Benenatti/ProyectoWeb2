# Sistema Hospitalario de Internaciones — Proyecto Web II

Aplicación web para la gestión de **admisiones, internaciones, enfermería y evaluaciones médicas** de un hospital. Desarrollada con **Node.js + Express + Pug + MySQL**, renderizando todas las vistas del lado del servidor.

---

## Estado del proyecto

🟢 **Funcional para ejecución y demostración local.**

Incluye autenticación por roles, gestión de pacientes, admisiones, internaciones, evaluaciones de enfermería, evoluciones médicas, estudios, indicaciones, altas, alergias, antecedentes de salud, contactos de emergencia, historial global y datos de demostración.

---

## Tecnologías

- **Node.js + Express** — servidor y rutas.
- **Pug** — motor de plantillas renderizado en el servidor.
- **MySQL + Sequelize** — base de datos, modelos y relaciones.
- **JWT + bcryptjs** — autenticación y hash de contraseñas.
- **express-validator** — validación de formularios.
- **method-override** — soporte de PUT/PATCH desde formularios HTML.
- **Bootstrap 5 + CSS propio** — interfaz responsive.
- **DataTables** — tablas interactivas.

---

## Requisitos

- Node.js 18 o superior.
- MySQL 8 o MariaDB.
- npm.

---

## Instalación local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Agustin-Benenatti/ProyectoWeb2.git
cd ProyectoWeb2
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Crear el archivo `.env` en la raíz

Copiá el ejemplo incluido:

```bash
cp .env.example .env
```

Y completá los valores:

```env
DB_NAME=hospital
DB_USER=root
DB_PASS=tu_password
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DIALECT=mysql
JWT_SECRET=una_clave_larga_y_segura
SESSION_TIMEOUT_MINUTES=10
NODE_ENV=development
```

> `JWT_SECRET` es obligatorio: el servidor no inicia si falta. Podés generar uno con cualquier cadena larga y aleatoria. En producción usá `NODE_ENV=production` para activar la cookie `Secure` y ocultar las cuentas de prueba del login.

### 4. Preparar la base de datos

**Opción A — Restaurar el backup incluido (recomendada para probar):**

El repositorio incluye `backup.sql` con el esquema completo (30 tablas) y los datos de demostración ya cargados. Solo hay que ejecutarlo:

```bash
mysql -u root -p < backup.sql
```

Esto crea la base `hospital` si no existe y deja todo listo para usar.

**Opción B — Crear las tablas y ejecutar el seed:**

```bash
node config/dbSync.js
node seeders/seed.js
```

> ⚠️ El seed usa `sync({ force: true })`: **borra y recrea todas las tablas** y carga los datos de prueba.

### 5. Iniciar la aplicación

```bash
npm start
```

Abrir en el navegador:

```
http://localhost:3000
```

---

## Usuarios de prueba

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | `admin@admin.com` | `admin` |
| Médico | `medico@medico.com` | `medico` |
| Enfermero | `enfermero@enfermero.com` | `enfermero` |
| Recepcionista | `recep@recep.com` | `recep` |

El sistema redirige a cada usuario a su panel según el rol. Los usuarios creados desde el CRUD de personal deben cambiar la contraseña en su primer ingreso.

---

## Roles y permisos

| Módulo | Admin | Médico | Enfermero | Recepción |
|---|:---:|:---:|:---:|:---:|
| Panel de administración | ✅ | — | — | — |
| Pacientes y contactos | ✅ | — | — | ✅ |
| Ficha clínica (alergias/antecedentes) | ✅ | — | ✅ | ✅ |
| Admisión | ✅ | — | — | ✅ |
| Internación | ✅ | ✅ | ✅ | — |
| Traslado de cama | ✅ | ✅ | ✅ | — |
| Cancelar internación por error | ✅ | ✅ | — | — |
| Habitaciones (consulta) | ✅ | ✅ | ✅ | ✅ |
| CRUD de habitaciones y camas | ✅ | — | — | — |
| Evaluación de enfermería | ✅ | — | ✅ | — |
| Editar / anular evaluaciones | ✅ | — | ✅ | — |
| Evaluación médica | ✅ | ✅ | — | — |
| Panel médico | ✅ | ✅ | — | — |
| Panel de enfermería | ✅ | — | ✅ | — |
| CRUD de personal | ✅ | — | — | — |

---

## Funcionalidades

### Autenticación y sesiones

- Login con email y contraseña.
- Contraseñas hasheadas con **bcrypt**.
- Sesión con **JWT** en cookie httpOnly.
- Expiración por **10 minutos de inactividad** (renovación deslizante).
- Cambio obligatorio de contraseña en el primer ingreso.
- Protección de rutas por rol.
- Límite de intentos de login y cookie `Secure` en producción.

### Pacientes

- Alta, edición, baja lógica y listado.
- Búsqueda y datos personales.
- **DNI duplicado**: aviso con modal y sin crear un registro repetido (compara ignorando puntos).
- **Ficha clínica** (`/ficha/paciente/:id`): alergias, antecedentes, medicamentos y antecedentes familiares.
  - Admin, recepción y enfermero pueden consultarla y cargar datos.
  - El enfermero **solo agrega**; las bajas y reactivaciones las hace admin/recepción.
- **Paciente NN**: admisión con DNI provisorio e identificación posterior por DNI.
- **Fusión de historial** al identificar un NN con un paciente existente, migrando también alergias y antecedentes.
- **Contactos de emergencia**: alta, listado y eliminación.
- **Historial global** con admisiones, internaciones, evaluaciones, evoluciones, indicaciones, estudios, alergias y antecedentes.

### Admisiones

- Registro de admisión con tipo (Emergencia, Urgencia, Consulta programada, Derivación).
- **Fecha y hora editables**: permite reservar turnos u operaciones para otro día.
- Las admisiones futuras se muestran como **Programadas**.
- Cancelación lógica por `PATCH`, con confirmación y bloqueo si la admisión ya tiene una internación activa.
- Listado de admisiones activas sin internación.
- Listado de pacientes NN pendientes de identificación.

### Internaciones

- Asignación de habitación y cama.
- Validación de **cama libre, higienizada y perteneciente a la habitación**.
- Validación de **sexo** para habitaciones compartidas.
- Bloqueo de doble internación activa.
- **Traslado de cama**: valida cama libre, higienizada y sexo; libera la cama anterior (libre y sucia).
- **Cancelación por error de carga**: solo si la internación no tiene registros clínicos; libera la cama y guarda el motivo.
- Alta médica con:
  - Indicaciones y cuidados.
  - Receta / medicación.
  - Seguimiento.
- Liberación de cama al alta (queda libre y sucia).
- Listado de internaciones activas e historial.

### Enfermería

- Panel con secciones laterales: indicaciones pendientes, realizadas, pacientes en espera e **internados activos**.
- Hora de admisión, badge de programada y botón directo **Nueva evaluación** por internado.
- Evaluación inicial con:
  - Síntomas y motivo.
  - Signos vitales validados en el servidor.
  - Plan de cuidados.
  - **Alergias** (catálogo).
  - **Antecedentes de salud**:
    - Enfermedades previas y cirugías.
    - Medicamentos actuales.
    - Antecedentes familiares.
  - Contacto de emergencia (visualización).
- Las evaluaciones **no borran** los datos existentes: muestran lo registrado y permiten sumar datos nuevos.
- **Aspecto general y observaciones** en la evaluación inicial.
- **Editar** y **anular** evaluaciones (baja lógica con motivo y fecha).
- Indicaciones médicas pendientes y realizadas.
- Historial de evaluaciones con estado activa/anulada.

### Médico

- Panel de pacientes pendientes de evaluación y en seguimiento.
- Evoluciones médicas múltiples con diagnóstico y tratamiento.
- **Estudios diagnósticos**: solicitud, resultado y estado.
- **Anulación** de evoluciones, estudios e indicaciones cargadas por error.
- Generación automática de indicaciones para enfermería.
- Historial de la internación y del paciente.

### Habitaciones

- Listado por ala, habitación y camas, mostrando **qué paciente ocupa cada cama**.
- Estado de cada cama: disponible/ocupada e higienizada/sucia.
- Acción para higienizar una cama (solo si está libre y sucia).
- **CRUD de habitaciones y camas solo para admin**:
  - Crear habitación con 0, 1 o 2 camas.
  - Editar número, ala y estado.
  - Agregar, editar y eliminar camas.
  - No elimina camas con historial ni da de baja habitaciones con internación activa.

### Personal

- CRUD de médicos, enfermeros y recepcionistas.
- Alta con creación automática de la cuenta de usuario.
- Baja lógica que también desactiva el acceso.
- Edición de datos y contraseña inicial.

---

## Base de datos

- **30 tablas**.
- Modelo normalizado en **3FN**.
- Claves primarias y foráneas.
- Restricciones `UNIQUE`, `NOT NULL` y valores por defecto.
- **CHECK constraints** para roles, estados, tipos, números de cama (1 o 2), peso/altura, signos vitales y fechas de internación.
- **UNIQUE** en nombre de ala, habitación por ala/número y cama por habitación/número.
- FKs de catálogos con `RESTRICT` y obra social con `SET NULL`, para no borrar historia clínica al eliminar un catálogo.
- `paciente.fecha_nacimiento` como `DATE`.
- `config/dbConstraints.js` aplica tipos, únicos, CHECKs y reglas de FK; `config/dbSync.js` lo ejecuta después del `sync`.
- La tabla `historial_medico` se conserva como estructura reservada; el flujo principal usa `admision`, `internacion`, `evaluacion_enfermeria` y `parte_medico`.
- Tablas catálogo: tipos de admisión, obras sociales, motivos, alas, cuidados, alergias, tipos de estudio, especializaciones.
- Tablas intermedias para relaciones muchos-a-muchos:
  - `paciente_alergia`
  - `asignacion_cama`
- Entidades clínicas separadas:
  - `evaluacion_enfermeria`
  - `parte_medico`
  - `indicacion_enfermeria`
  - `estudio`
  - `antecedente`, `medicamento_paciente`, `antecedente_familiar`

### Backup y restauración

El repositorio incluye `backup.sql`, un dump completo con el esquema y los datos de demostración listo para restaurar:

```bash
mysql -u root -p < backup.sql
```

Para generar un backup nuevo de la base actual:

```bash
mysqldump -u root -p --single-transaction --databases hospital > respaldo.sql
```

Para restaurarlo:

```bash
mysql -u root -p < respaldo.sql
```

> ⚠️ La restauración reemplaza las tablas de la base `hospital`. Hacé un backup antes si tenés datos propios.

---

## Datos de demostración

El seed carga:

- 7 pacientes (incluye un paciente NN).
- 7 admisiones.
- 5 internaciones (4 activas y 1 con alta).
- 5 evaluaciones de enfermería.
- 5 partes médicos.
- 5 indicaciones a enfermería (2 pendientes).
- 3 estudios (1 solicitado y 2 con resultado).
- 6 contactos de emergencia.
- 4 antecedentes, 2 medicamentos y 3 antecedentes familiares.
- 3 médicos, 2 enfermeros y 2 recepcionistas.
- 4 usuarios del sistema.
- 40 habitaciones y 60 camas (20 habitaciones con 2 camas y 20 con 1).
- Catálogos completos.

Esto permite recorrer el flujo completo desde la admisión hasta el alta.

---

## Estructura del proyecto

```
ProyectoWeb2/
├── config/                 # Conexión, credenciales, asociaciones y sync
├── controllers/            # Lógica de cada módulo
├── middlewares/            # Autenticación, roles y validaciones
├── models/                 # Modelos Sequelize
├── public/                 # Imágenes y archivos estáticos
├── route/                  # Definición de rutas
├── seeders/                # Datos iniciales y de demostración
├── utils/                  # Helpers de alergias y antecedentes
├── validators/             # Validaciones de formularios
├── views/
│   ├── layout.pug
│   ├── auth/
│   ├── dashboards/
│   ├── admision/
│   ├── pacientes/
│   ├── internacion/
│   ├── enfermeria/
│   ├── medico/
│   ├── personal/
│   ├── habitacion/
│   └── errores/
├── app.js
├── .env.example            # Variables de entorno de ejemplo
├── backup.sql              # Esquema + datos de demostración
├── package.json
└── README.md
```

---

## Endpoints principales

### Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/login` | Formulario de login |
| POST | `/login` | Iniciar sesión |
| POST | `/logout` | Cerrar sesión |
| GET | `/cambiar-password` | Formulario de cambio de contraseña |
| POST | `/cambiar-password` | Guardar nueva contraseña |

### Dashboards

| Ruta | Rol |
|---|---|
| `/admin` | Admin |
| `/medico` | Médico |
| `/enfermero` | Enfermero |
| `/recepcionista` | Recepción |

### Pacientes

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/pacientes` | Listado |
| GET | `/pacientes/crear` | Formulario de alta |
| POST | `/pacientes/cargar` | Crear paciente |
| GET | `/pacientes/editar/:id` | Formulario de edición |
| PUT | `/pacientes/editar/:id` | Actualizar paciente |
| PATCH | `/pacientes/baja/:id` | Baja / activación lógica |
| GET/POST | `/pacientes/:id/identificar` | Identificar paciente NN |
| GET/POST | `/pacientes/:id/contactos` | Ver / agregar contactos |
| POST | `/pacientes/:id/contactos/:idContacto/eliminar` | Eliminar contacto |
| GET | `/ficha/paciente/:id` | Ficha clínica (alergias/antecedentes) |
| POST | `/ficha/paciente/:id/alergias` | Agregar alergia |
| PATCH | `/ficha/paciente/:id/alergias/:idAlergia/baja` | Quitar alergia (admin/recepción) |
| POST | `/ficha/paciente/:id/antecedentes` | Agregar antecedente |
| POST | `/ficha/paciente/:id/medicamentos` | Agregar medicamento |
| POST | `/ficha/paciente/:id/familiares` | Agregar antecedente familiar |

### Admisión

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admision` | Panel de admisión |
| GET | `/admision/nueva` | Nueva admisión |
| POST | `/admision/buscar-paciente` | Buscar paciente por DNI |
| POST | `/admision/crear` | Registrar admisión |
| GET | `/admision/listaAdmisiones` | Admisiones activas |
| PATCH | `/admision/baja/:id` | Cancelar admisión |
| GET/POST | `/admision/nn` | Admisión de paciente NN |
| GET | `/admision/nn-pendientes` | NN pendientes de identificar |

### Internación

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/internacion` | Listado de internaciones |
| GET | `/internacion/generar-internacion/:id_admision` | Asignar cama |
| POST | `/internacion/crear` | Crear internación |
| GET/PATCH | `/internacion/:id/alta` | Formulario y confirmación de alta |
| GET/PATCH | `/internacion/:id/trasladar` | Trasladar a otra cama |
| GET/PATCH | `/internacion/:id/cancelar` | Cancelar internación por error |
| GET | `/internacion/historial/:id` | Historial de la internación |

### Enfermería

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/enfermero` | Panel de enfermería |
| GET | `/enfermeria/evaluar/:id_internacion` | Formulario de evaluación |
| POST | `/enfermeria/evaluar/:id_internacion` | Guardar evaluación |
| GET/POST | `/enfermeria/evaluaciones/:id/editar` | Editar evaluación |
| PATCH | `/enfermeria/evaluaciones/:id/anular` | Anular evaluación |
| POST | `/enfermeria/indicaciones/:id/realizar` | Marcar indicación realizada |

### Médico

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/medico` | Panel médico |
| GET | `/personal-medico/evaluar/:id_internacion` | Formulario de evolución |
| POST | `/personal-medico/evaluar/:id_internacion` | Guardar evolución |
| POST | `/personal-medico/estudios/:id_internacion` | Solicitar estudio |
| POST | `/personal-medico/estudios/:id_estudio/resultado` | Registrar resultado |
| PATCH | `/personal-medico/estudios/:id/anular` | Anular estudio |
| PATCH | `/personal-medico/partes/:id/anular` | Anular evolución médica |
| PATCH | `/personal-medico/indicaciones/:id/anular` | Anular indicación |

### Habitaciones e historial

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/habitacion` | Listado de habitaciones y camas |
| PATCH | `/habitacion/:id/higienizar` | Marcar cama higienizada |
| GET/POST | `/habitacion/nueva` | Crear habitación (admin) |
| GET/PUT | `/habitacion/:id/editar` | Editar habitación (admin) |
| PATCH | `/habitacion/:id/baja` | Dar de baja habitación (admin) |
| POST | `/habitacion/:id/camas` | Agregar cama (admin) |
| PUT | `/habitacion/camas/:idCama` | Editar cama (admin) |
| PATCH | `/habitacion/camas/:idCama/baja` | Eliminar cama (admin) |
| GET | `/historial/paciente/:id` | Historial global del paciente |

### Personal (solo admin)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admin/personal` | Listado de personal |
| GET | `/admin/personal/:tipo/nuevo` | Formulario de alta |
| POST | `/admin/personal/:tipo` | Crear personal y usuario |
| GET | `/admin/personal/:tipo/:id/editar` | Formulario de edición |
| PUT | `/admin/personal/:tipo/:id` | Actualizar |
| PATCH | `/admin/personal/:tipo/:id/estado` | Baja / reactivación |

`tipo` puede ser `medicos`, `enfermeros` o `recepcionistas`.

---

## Problemas encontrados y soluciones

| Problema | Solución |
|---|---|
| Node.js no estaba instalado en el entorno de desarrollo | Se instaló una versión portable y se documentó el requisito. |
| El `.env` de ejemplo tenía un host inválido (`123.45.6`) | Se reemplazó por `127.0.0.1` y se agregó `JWT_SECRET`. |
| La sesión duraba 8 horas y persistía al reiniciar | Se implementó JWT con expiración deslizante de 10 minutos de inactividad. |
| El paciente NN no podía fusionarse con un paciente real | Se agregó identificación por DNI y fusión transaccional de admisiones, internaciones y evaluaciones. |
| La fusión del NN perdía alergias y antecedentes | Se migran también `paciente_alergia`, `antecedente`, `medicamento_paciente` y `antecedente_familiar`, consolidando flags. |
| La fecha de admisión siempre era hoy | Se hizo editable con fecha y hora, y las futuras se muestran como **Programadas**. |
| Las alergias y antecedentes se volvían a pedir en cada internación | Se centralizaron en la ficha clínica del paciente; la evaluación ahora solo suma datos nuevos y no borra los existentes. |
| No se podían editar ni anular evaluaciones | Se agregaron edición y baja lógica con motivo y fecha. |
| No se podían corregir evoluciones, estudios o indicaciones | Se agregó anulación lógica; al anular un parte también se anulan sus indicaciones pendientes. |
| Los botones Modificar/Eliminar de habitaciones no funcionaban | Se implementó el CRUD de habitaciones y camas solo para admin. |
| El DNI con puntos no se encontraba en la búsqueda | Se normaliza con `REPLACE` y se valida el duplicado ignorando puntos. |
| Un error de validación al editar paciente rompía la vista | Se corrigió el middleware y la vista devuelve 400 conservando el id. |
| Se podía higienizar una cama ocupada | Se valida en el servidor que la cama esté libre. |
| No había restricciones de integridad en la BD | Se agregaron CHECKs, UNIQUEs, tipos y reglas de FK (`config/dbConstraints.js`). |
| La validación de cama/sexo/higiene era solo del lado del cliente | Se revalidó en el servidor antes de crear la internación. |
| Las alergias estaban como texto libre | Se normalizaron con catálogo `alergia` y tabla intermedia `paciente_alergia`. |
| Los antecedentes de salud no existían | Se agregaron `antecedente`, `medicamento_paciente` y `antecedente_familiar`. |
| Las vistas estaban mezcladas en `views/` | Se reorganizaron por módulo (`pacientes/`, `internacion/`, `medico/`, etc.). |
| El diseño no era usable en móviles | Se agregó menú lateral responsive, viewport, tablas con scroll y formularios fluidos. |
| El seed no permitía demostrar el flujo completo | Se agregó un escenario completo con admisiones, internaciones, evaluaciones, estudios y altas. |

---

## Notas

- La aplicación está pensada para ejecutarse en local.
- El seed es destructivo: usar solo en entornos de prueba.
- Para producción se recomienda cambiar todas las contraseñas de prueba y usar un `JWT_SECRET` seguro.
- `JWT_SECRET` es obligatorio: si falta, el servidor no inicia.
- En producción, `NODE_ENV=production` activa la cookie `Secure` y oculta las cuentas de prueba del login.
- `config/dbConstraints.js` se ejecuta desde `config/dbSync.js` y también se puede correr solo con `node config/dbConstraints.js`.
- El `backup.sql` incluido ya trae el esquema con CHECKs, tipos y reglas de FK, y el seed crea 60 camas (habitaciones de 1 y 2 camas).
- `npm start` usa `node app.js` y `npm run dev` usa nodemon. El puerto se toma de `PORT` (por defecto 3000). El proyecto está pensado para ejecutarse en local; no requiere despliegue.
