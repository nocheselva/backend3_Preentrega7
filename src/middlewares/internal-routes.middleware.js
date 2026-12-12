import { appConfig } from '../config/env.config.js';

export function blockInternalEndpointInProduction(endpointName = 'endpoint interno') {
  return (_req, res, next) => {
    if (appConfig.nodeEnv === 'production' && appConfig.restrictInternalInProd) {
      return res.status(403).json({
        ok: false,
        error: {
          code: 'FORBIDDEN_IN_PRODUCTION',
          type: 'FORBIDDEN',
          message: `El ${endpointName} está deshabilitado en entorno de producción.`,
          details: null,
        },
      });
    }
    return next();
  };
}