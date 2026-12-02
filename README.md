# Backend — Gestión de plantas y registros de riego

Proyecto del Grupo 03 para el curso Desarrollo de Backend (ICINF1108).

API REST desarrollada con NestJS y TypeScript para administrar usuarios, especies, plantas y registros de riego, incorporando arquitectura en capas desacoplada, autenticación con JWT, control de acceso basado en roles (`admin` / `user`), rotación de refresh tokens y recuperación segura de contraseñas. Los datos se almacenan en SQLite mediante TypeORM.

## Tecnologías

- NestJS y TypeScript.
- TypeORM y SQLite.
- `@nestjs/jwt`, `argon2` (Argon2id) y `cookie-parser`.
- `class-validator` y `class-transformer`.
- Swagger / OpenAPI.
- Jest y Supertest (pruebas unitarias y E2E).

## Organización del código

```text
src/
  controllers/          Rutas, validación de entrada, cookies y control de acceso HTTP
  domain/               Modelos de dominio puros con reglas de negocio (sin TypeORM)
  dto/                  Validación de entradas y documentación de respuestas
  mappers/              Conversión bidireccional entre Dominio, Persistencia y Respuesta HTTP
  migrations/           Migraciones del esquema de la base de datos
  repositories/         Consultas de persistencia específicas sobre TypeORM
  schemas/entities/     Entidades de infraestructura y mapeo relacional TypeORM
  security/             Hashing Argon2id, firma/validación JWT, JwtAuthGuard y RolesGuard
  seeders/              Carga de datos iniciales de ejemplo
  services/             Orquestación de casos de uso y lógica de aplicación
  app.module.ts         Registro de módulos, controladores, servicios y proveedores
  data-source.ts        Configuración de TypeORM para ejecutar migraciones
  http-error.filter.ts  Filtro global con formato uniforme de errores HTTP
  main.ts               Inicio del servidor, CORS, cookies, pipes y Swagger
```

Una solicitud llega al controlador, pasa por los guards de autenticación y roles cuando corresponde, valida sus datos mediante DTOs y delega la operación al servicio. Los servicios trabajan con modelos puros de `src/domain/` y persisten los cambios a través de repositorios y mappers, manteniendo la lógica de negocio aislada de TypeORM.

## Entidades y relaciones

- **Usuario:** `id`, `nombre`, `email`, `password_hash`, `rol` (`admin` o `user`), `activo` y `token_version`.
- **Especie:** `id`, `nombre_comun`, `nombre_cientifico`, `origen` y `descripcion`.
- **Planta:** `id`, `nombre`, `apodo`, `ubicacion`, `estado_salud`, `fecha_ingreso`, `fecha_adquisicion`, `especie_id` y `usuario_id`.
- **Registro de riego:** `id`, `fecha_riego`, `cantidad_ml`, `observaciones` y `planta_id`.
- **RefreshToken:** `id`, `usuario_id`, `token_hash`, `expires_at`, `revoked`, `replaced_by_hash` y `created_at`.
- **PasswordResetToken:** `id`, `jti`, `usuario_id`, `expires_at`, `used` y `created_at`.

Relaciones:

- Un usuario puede tener varias plantas, múltiples refresh tokens y solicitudes de recuperación de contraseña.
- Una especie puede estar asociada a varias plantas.
- Una planta puede tener varios registros de riego.

La base de datos define eliminación en cascada de plantas al eliminar su especie, de registros de riego al eliminar su planta, y de tokens al eliminar su usuario. Al eliminar un usuario, sus plantas permanecen con `usuario_id` en `null`.

## Diagrama de clases

```mermaid
classDiagram
    class UsuarioDomain {
        +number id
        +string nombre
        +string email
        +string rol
        +boolean activo
        +string password_hash
        +number token_version
        +puedeIniciarSesion() boolean
        +actualizarDatos() void
        +cambiarPasswordEInvalidarSesiones() void
    }

    class EspecieDomain {
        +number id
        +string nombre_comun
        +string nombre_cientifico
        +string origen
        +string descripcion
    }

    class PlantaDomain {
        +number id
        +string nombre
        +string apodo
        +string ubicacion
        +string estado_salud
        +Date fecha_ingreso
        +string fecha_adquisicion
        +number especie_id
        +number usuario_id
    }

    class RegistroRiegoDomain {
        +number id
        +Date fecha_riego
        +number cantidad_ml
        +string observaciones
        +number planta_id
        +validarPlantaAptaParaRiego() void
        +actualizarDatos() void
    }

    UsuarioDomain "0..1" -- "0..*" PlantaDomain : tiene
    EspecieDomain "0..1" -- "0..*" PlantaDomain : clasifica
    PlantaDomain "1" -- "0..*" RegistroRiegoDomain : registra
```

## Diagrama de base de datos

```mermaid
erDiagram
    usuarios o|--o{ plantas : tiene
    usuarios ||--o{ refresh_tokens : posee
    usuarios ||--o{ password_reset_tokens : solicita
    especies o|--o{ plantas : clasifica
    plantas ||--o{ registros_riego : registra

    usuarios {
        integer id PK
        varchar nombre
        varchar email UK
        varchar password_hash
        varchar rol
        boolean activo
        integer token_version
    }

    refresh_tokens {
        integer id PK
        integer usuario_id FK
        varchar token_hash UK
        datetime expires_at
        boolean revoked
        varchar replaced_by_hash
        datetime created_at
    }

    password_reset_tokens {
        integer id PK
        varchar jti UK
        integer usuario_id FK
        datetime expires_at
        boolean used
        datetime created_at
    }

    especies {
        integer id PK
        varchar nombre_comun
        varchar nombre_cientifico
        varchar origen
        text descripcion
    }

    plantas {
        integer id PK
        varchar nombre
        varchar ubicacion
        varchar estado_salud
        date fecha_ingreso
        integer especie_id FK
        varchar apodo
        date fecha_adquisicion
        integer usuario_id FK
    }

    registros_riego {
        integer id PK
        integer planta_id FK
        datetime fecha_riego
        integer cantidad_ml
        varchar observaciones
    }
```

`PK` identifica una clave primaria, `FK` una clave foránea y `UK` una restricción de unicidad.

## Requisitos

- Node.js (v20 o superior) y npm.
- Git.

## Instalación

```powershell
git clone https://github.com/CMardones06/backend-2026-grupo-03.git
cd backend-2026-grupo-03
npm install
```

## Configuración y base de datos

La aplicación utiliza las siguientes variables de entorno (ver `.env.example`):

| Variable | Valor predeterminado | Propósito |
| --- | --- | --- |
| `PORT` | `3000` | Puerto del servidor HTTP |
| `NODE_ENV` | `development` | Entorno de ejecución (`development`, `production`, `test`) |
| `DB_DATABASE` | `database.sqlite` | Ruta del archivo SQLite |
| `JWT_SECRET` | — | Clave secreta para firmar y verificar JWT (mínimo 32 caracteres) |
| `JWT_ACCESS_EXPIRES` | `15m` | Tiempo de vida del token de acceso |
| `JWT_RECOVERY_EXPIRES` | `15m` | Tiempo de vida del token de recuperación de contraseña |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Orígenes permitidos para solicitudes con credenciales |
| `FRONTEND_URL` | `http://localhost:3000` | URL base utilizada en enlaces de recuperación en modo desarrollo |

Ejemplo en PowerShell para levantar el proyecto en una base de verificación independiente:

```powershell
$env:PORT = '3001'
$env:DB_DATABASE = 'verificacion-seed.sqlite'
$env:JWT_SECRET = 'clave-secreta-local-de-verificacion-2026'
npm run build
npm run migration:run
npm run seed
npm run start:prod
```

Para iniciar en modo desarrollo:

```powershell
npm run start:dev
```

Las migraciones crean el esquema de la base de datos automáticamente al iniciar si `migrationsRun` está activo, o mediante `npm run migration:run`. El seed reinicia las tablas de ejemplo y carga dos usuarios iniciales (uno con rol `admin` y otro con rol `user`), dos especies, dos plantas y dos registros de riego.

## Despliegue local con Docker

Se requiere Docker Desktop con Docker Compose. Crea el archivo `.env` a partir de `.env.example` y configura un `JWT_SECRET` propio, aleatorio y seguro. No subas `.env` al repositorio.

### Comandos

Desde la raíz del proyecto:

```powershell
# Construir la imagen
docker compose build

# Iniciar la API y el visor SQLite
docker compose up -d

# Consultar el estado
docker compose ps

# Consultar los logs de la API
docker compose logs -f api

# Detener los servicios
docker compose down

## Seguridad, autenticación y autorización

- **Hashing de contraseñas:** Todas las claves se almacenan utilizando `Argon2id` y nunca se exponen en respuestas ni logs.
- **Tokens JWT:**
  - **Access Token (`type: "access"`):** De corta duración (`15m`), incluye `sub`, `email`, `rol` y `ver` (`token_version`). Se envía en el encabezado `Authorization: Bearer <token>`.
  - **Refresh Token:** Token opaco de alta entropía almacenado como hash SHA-256 en SQLite y entregado mediante cookie `HttpOnly` (`SameSite=Lax`) y cuerpo JSON. Implementa rotación en cada renovación y detección de reutilización (si un token ya revocado vuelve a usarse, se revocan todas las sesiones activas del usuario).
  - **Recovery Token (`type: "recovery"`):** JWT exclusivo de un solo uso identificado por `jti` y almacenado en `password_reset_tokens`. Al restablecer la contraseña, se marca como usado, se anulan otros tokens pendientes, se revocan los refresh tokens y se incrementa `token_version` para invalidar cualquier sesión abierta.
- **Protección contra abuso:** Bloqueo temporal tras 5 intentos fallidos de inicio de sesión (`429 Too Many Requests`) y límite de frecuencia en solicitudes de recuperación de contraseña.

### Matriz de permisos por recurso

| Recurso | Operaciones públicas | Requiere autenticación (`user` o `admin`) | Solo `admin` |
| --- | --- | --- | --- |
| **Auth (`/auth`)** | `registro`, `login`, `refresh`, `logout`, `forgot-password`, `reset-password` | `GET /auth/me` | — |
| **Usuarios (`/usuarios`)** | — | — | `POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| **Especies (`/especies`)** | `GET`, `GET /:id` | — | `POST`, `PUT /:id`, `DELETE /:id` |
| **Plantas (`/plantas`)** | — | `POST`, `GET`, `GET /:id`, `PUT /:id` | `DELETE /:id` |
| **Riegos (`/riegos`)** | — | `POST`, `GET`, `GET /:id`, `PUT /:id` | `DELETE /:id` |

## Endpoints

### Autenticación (`/auth`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/auth/registro` | Registra un usuario nuevo con rol `user` (contraseña mínima de 12 caracteres) |
| `POST` | `/auth/login` | Autentica credenciales y emite `access_token` + `refresh_token` |
| `GET` | `/auth/me` | Devuelve el perfil del usuario autenticado actual |
| `POST` | `/auth/refresh` | Renueva el `access_token` aplicando rotación de `refresh_token` |
| `POST` | `/auth/logout` | Cierra la sesión actual revocando el `refresh_token` y limpiando la cookie |
| `POST` | `/auth/forgot-password` | Genera una solicitud de recuperación con respuesta uniforme (sin filtrar existencia del correo) |
| `POST` | `/auth/reset-password` | Valida el token `recovery`, actualiza la contraseña e invalida sesiones previas |

### Recursos de negocio

| Recurso | Crear | Listar | Consultar | Actualizar | Eliminar |
| --- | --- | --- | --- | --- | --- |
| Usuarios | `POST /usuarios` | `GET /usuarios` | `GET /usuarios/{id}` | `PUT /usuarios/{id}` | `DELETE /usuarios/{id}` |
| Especies | `POST /especies` | `GET /especies` | `GET /especies/{id}` | `PUT /especies/{id}` | `DELETE /especies/{id}` |
| Plantas | `POST /plantas` | `GET /plantas` | `GET /plantas/{id}` | `PUT /plantas/{id}` | `DELETE /plantas/{id}` |
| Riegos | `POST /riegos` | `GET /riegos` | `GET /riegos/{id}` | `PUT /riegos/{id}` | `DELETE /riegos/{id}` |

### Paginación y filtros

Usuarios utiliza `pagina` y `limite`, permite filtrar por rol y ordenar los resultados:

```text
GET /usuarios?rol=user&ordenar_por=nombre&direccion=asc&pagina=1&limite=1
```

Su respuesta contiene `items`, `total`, `pagina`, `limite` y `total_paginas`.

Especies, plantas y riegos utilizan `page` y `limit`:

```text
GET /plantas?page=1&limit=10
```

Sus respuestas contienen `data`, `total`, `page` y `lastPage`. La página mínima es `1` y el límite permitido es de `1` a `100`.

## Validaciones y reglas de negocio

- El correo de un usuario debe tener un formato válido y ser único.
- Las contraseñas deben tener al menos 12 caracteres y en el registro público no se permite autoasignación de rol.
- El rol debe ser `admin` o `user`.
- Los identificadores deben ser enteros.
- Las relaciones referenciadas (`especie_id`, `usuario_id`, `planta_id`) deben existir.
- La cantidad de riego debe ser un entero mayor que cero.
- La fecha de riego no puede ser posterior a la fecha y hora actual.
- No se pueden registrar nuevos riegos ni reasignar riegos a una planta con estado `Muerta`.

## Respuestas y errores

- `200`: consulta, actualización, operación de autenticación o eliminación exitosa.
- `201`: creación exitosa.
- `400`: identificador con formato inválido o incumplimiento de reglas de negocio.
- `401`: token ausente, inválido, expirado, de propósito incorrecto o sesión revocada.
- `403`: usuario autenticado sin permisos suficientes para el recurso.
- `404`: recurso inexistente.
- `409`: conflicto por correo duplicado.
- `422`: datos rechazados por las validaciones de entrada.
- `429`: exceso de intentos fallidos de inicio de sesión o solicitudes de recuperación.

Todos los errores utilizan esta estructura uniforme:

```json
{
  "error": {
    "code": "USUARIO_NO_ENCONTRADO",
    "message": "No existe un usuario con el id 999999",
    "details": []
  }
}
```

## Documentación Swagger

Con el servidor iniciado:

- Puerto predeterminado: http://localhost:3000/api
- Configuración de verificación: http://localhost:3001/api

Swagger incluye soporte de autenticación Bearer (`Authorize`) y documenta todas las operaciones, parámetros, esquemas y códigos de error.

## Pruebas automatizadas y manuales

El proyecto incluye pruebas unitarias, de integración y end-to-end (E2E).

### Pruebas unitarias y cobertura

Para ejecutar las pruebas unitarias con cobertura:

```powershell
npx jest --config .\jest.config.ts --runInBand --coverage --coverageReporters=text
```

Se exige una cobertura global mínima del 85 % en las siguientes métricas:

- Statements: 85 %.
- Branches: 85 %.
- Functions: 85 %.
- Lines: 85 %.

### Pruebas de integración

```powershell
npm run test:integration
```

Utilizan SQLite real en una base de datos temporal, migraciones y repositorios reales para verificar la persistencia y las relaciones entre entidades.

### Pruebas end-to-end (E2E)

```powershell
npm run test:e2e -- --runInBand
```

Prueban la API mediante HTTP real, incluyendo:

- Inicio de sesión, acceso a rutas protegidas y cierre de sesión.
- Revocación de refresh tokens.
- Recuperación y restablecimiento de contraseña, rechazo de reutilización e invalidación de sesiones anteriores.
- Restricciones de acceso: respuestas 401 para solicitudes sin autenticación y 403 para usuarios sin permisos.
- Operaciones administrativas autorizadas.

### Calidad y compilación

```powershell
npm run lint
npx prettier --check "src/**/*.ts" "test/**/*.ts"
npm run build
```

### Integración continua (CI)

El workflow `.github/workflows/ci.yml` ejecuta automáticamente:

1. Instalación reproducible de dependencias mediante `npm ci`.
2. Verificación de formato con Prettier.
3. Análisis estático con Oxlint.
4. Pruebas unitarias con cobertura.
5. Pruebas de integración.
6. Pruebas E2E.
7. Compilación de la aplicación.

El workflow se ejecuta ante los eventos y ramas configurados en GitHub Actions. La ejecución remota debe verificarse una vez publicados los cambios.

### Verificaciones manuales

Las solicitudes manuales de verificación se encuentran en:

- `test/pruebas-api.http`
- `test/pruebas-api.postman_collection.json`

## Integrantes

- Josefa Ines Duarte Inostroza.
- Keisy Dayana Epul Landero.
- Maria Rayen Henriquez Cayuqueo.
- Camila Angelina Mardones Molina.