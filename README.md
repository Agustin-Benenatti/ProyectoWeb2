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

```env
DB_NAME=hospital
DB_USER=root
DB_PASS=tu_password
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DIALECT=mysql
JWT_SECRET=una_clave_larga_y_segura
SESSION_TIMEOUT_MINUTES=10
```

> `JWT_SECRET` es obligatorio para firmar las sesiones. Podés generar uno con cualquier cadena larga y aleatoria.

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
| Admisión | ✅ | — | — | ✅ |
| Internación | ✅ | ✅ | ✅ | — |
| Habitaciones | ✅ | ✅ | ✅ | ✅ |
| Evaluación de enfermería | ✅ | — | ✅ | — |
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

### Pacientes

- Alta, edición, baja lógica y listado.
- Búsqueda y datos personales.
- **Paciente NN**: admisión con DNI provisorio e identificación posterior por DNI.
- **Fusión de historial** al identificar un NN con un paciente existente.
- **Contactos de emergencia**: alta, listado y eliminación.
- **Historial global** con admisiones, internaciones, evaluaciones, evoluciones, indicaciones, estudios, alergias y antecedentes.

### Admisiones

- Registro de admisión con tipo (Emergencia, Urgencia, Consulta programada, Derivación).
- Cancelación lógica.
- Listado de admisiones activas sin internación.
- Listado de pacientes NN pendientes de identificación.

### Internaciones

- Asignación de habitación y cama.
- Validación de **cama libre, higienizada y perteneciente a la habitación**.
- Validación de **sexo** para habitaciones compartidas.
- Bloqueo de doble internación activa.
- Alta médica con:
  - Indicaciones y cuidados.
  - Receta / medicación.
  - Seguimiento.
- Liberación de cama al alta (queda libre y sucia).
- Listado de internaciones activas e historial.

### Enfermería

- Panel de pacientes en espera.
- Evaluación inicial con:
  - Síntomas y motivo.
  - Signos vitales.
  - Plan de cuidados.
  - **Alergias** (catálogo).
  - **Antecedentes de salud**:
    - Enfermedades previas y cirugías.
    - Medicamentos actuales.
    - Antecedentes familiares.
  - Contacto de emergencia (visualización).
- Indicaciones médicas pendientes y realizadas.
- Historial de evaluaciones.

### Médico

- Panel de pacientes pendientes de evaluación y en seguimiento.
- Evoluciones médicas múltiples con diagnóstico y tratamiento.
- **Estudios diagnósticos**: solicitud, resultado y estado.
- Generación automática de indicaciones para enfermería.
- Historial de la internación y del paciente.

### Habitaciones

- Listado por ala, habitación y camas.
- Estado de cada cama: disponible/ocupada e higienizada/sucia.
- Acción para higienizar una cama.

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
- 40 habitaciones y 80 camas.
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

### Admisión

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admision` | Panel de admisión |
| GET | `/admision/nueva` | Nueva admisión |
| POST | `/admision/buscar-paciente` | Buscar paciente por DNI |
| POST | `/admision/crear` | Registrar admisión |
| GET | `/admision/listaAdmisiones` | Admisiones activas |
| GET | `/admision/baja/:id` | Cancelar admisión |
| GET/POST | `/admision/nn` | Admisión de paciente NN |
| GET | `/admision/nn-pendientes` | NN pendientes de identificar |

### Internación

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/internacion` | Listado de internaciones |
| GET | `/internacion/generar-internacion/:id_admision` | Asignar cama |
| POST | `/internacion/crear` | Crear internación |
| GET/PATCH | `/internacion/:id/alta` | Formulario y confirmación de alta |
| GET | `/internacion/historial/:id` | Historial de la internación |

### Enfermería

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/enfermero` | Panel de enfermería |
| GET | `/enfermeria/evaluar/:id_internacion` | Formulario de evaluación |
| POST | `/enfermeria/evaluar/:id_internacion` | Guardar evaluación |
| POST | `/enfermeria/indicaciones/:id/realizar` | Marcar indicación realizada |

### Médico

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/medico` | Panel médico |
| GET | `/personal-medico/evaluar/:id_internacion` | Formulario de evolución |
| POST | `/personal-medico/evaluar/:id_internacion` | Guardar evolución |
| POST | `/personal-medico/estudios/:id_internacion` | Solicitar estudio |
| POST | `/personal-medico/estudios/:id_estudio/resultado` | Registrar resultado |

### Habitaciones e historial

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/habitacion` | Listado de habitaciones y camas |
| PATCH | `/habitacion/:id/higienizar` | Marcar cama higienizada |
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
