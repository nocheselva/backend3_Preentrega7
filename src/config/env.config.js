import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const VALID_ENVS = ['development', 'test', 'production'];

export function validateEnv(env = process.env) {
  const nodeEnv = (env.NODE_ENV || 'development').trim();
  const missing = [];
  const warnings = [];

  if (!VALID_ENVS.includes(nodeEnv)) {
    throw new Error(
      `[CRITICAL CONFIG ERROR]: NODE_ENV inválido ("${nodeEnv}"). Valores permitidos: ${VALID_ENVS.join(', ')}.`
    );
  }

  const rawPort = env.PORT ?? '8080';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(
      `[CRITICAL CONFIG ERROR]: La variable PORT ("${rawPort}") debe ser un número entero entre 1 y 65535.`
    );
  }

  if (!env.MONGODB_URI || String(env.MONGODB_URI).trim() === '') {
    missing.push('MONGODB_URI');
  }

  if (nodeEnv === 'test' && (!env.TEST_MONGODB_URI || String(env.TEST_MONGODB_URI).trim() === '')) {
    missing.push('TEST_MONGODB_URI');
  }

  if (nodeEnv === 'production') {
    if (!env.JWT_SECRET || String(env.JWT_SECRET).trim() === '') {
      missing.push('JWT_SECRET');
    }
    if (!env.LOG_LEVEL || String(env.LOG_LEVEL).trim() === '') {
      warnings.push('LOG_LEVEL no definido en producción; se usará "info".');
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `[CRITICAL CONFIG ERROR]: Faltan variables de entorno críticas para "${nodeEnv}": ${missing.join(', ')}.`
    );
  }

  return Object.freeze({
    nodeEnv,
    port,
    mongodbUri: env.MONGODB_URI,
    mongoUri: env.MONGODB_URI,
    testMongodbUri: env.TEST_MONGODB_URI || '',
    jwtSecret: env.JWT_SECRET || '',
    logLevel: env.LOG_LEVEL || (nodeEnv === 'production' ? 'info' : 'debug'),
    externalServiceUrl: env.EXTERNAL_SERVICE_URL || '',
    restrictInternalInProd:
      String(env.RESTRICT_INTERNAL_ENDPOINTS_IN_PROD ?? 'true').toLowerCase() === 'true',
    warnings,
  });
}

let cachedConfig = null;

export function getAppConfig() {
  if (!cachedConfig) {
    cachedConfig = validateEnv();
  }
  return cachedConfig;
}

export const appConfig = new Proxy(
  {},
  {
    get(_target, prop) {
      return getAppConfig()[prop];
    },
  }
);

export const config = appConfig;