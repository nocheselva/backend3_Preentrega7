# ShipNow API — Pre-entrega Módulo 8 (Performance, escalabilidad y Docker)

API backend de **ShipNow** desarrollada con Node.js, Express y MongoDB/Mongoose, con manejo centralizado de errores, logging en Winston, documentación en Swagger UI (`/api/docs`), carga de archivos con Multer, pruebas funcionales con Mocha/Chai/Supertest y contenedorización con Docker.

- **Repositorio:** `https://github.com/nocheselva/backend3_Preentrega8.git`

## Requisitos previos

- **Node.js** (v20 o v22 recomendado)
- **MongoDB** (local o clúster en la nube)
- **Docker** (opcional si ejecutas en local con Node.js; necesario para construir y levantar la imagen)
- Archivos de entorno configurados a partir de `.env.example`

## Variables de entorno y puerto

Crea tu archivo `.env` tomando como base `.env.example` (y si usas una base separada para pruebas, configura `TEST_MONGODB_URI` o `.env.test`):

- `NODE_ENV`: entorno de ejecución (`development`, `test` o `production`).
- `PORT`: puerto HTTP en el que escucha la API (por defecto `8080`).
- `MONGODB_URI`: URI de conexión a MongoDB para desarrollo y producción.
- `TEST_MONGODB_URI`: URI de conexión a MongoDB para la suite de pruebas.
- `JWT_SECRET`: clave secreta para firma/verificación de tokens JWT (obligatoria en `production`).
- `LOG_LEVEL`: nivel de logs de Winston (`debug`, `http`, `info`, `warning`, `error`, `fatal`).
- `EXTERNAL_SERVICE_URL`: URL base de servicios externos integrados (si aplica).
- `RESTRICT_INTERNAL_ENDPOINTS_IN_PROD`: `true` o `false` para restringir o habilitar endpoints internos en `production`.

Al iniciar, la aplicación valida las variables críticas mediante `src/config/env.config.js` y **no arranca** si falta alguna variable obligatoria para el entorno activo, mostrando un mensaje de error claro.

## Cómo correr la API localmente

1. Instala dependencias:
   ```bash
   npm install