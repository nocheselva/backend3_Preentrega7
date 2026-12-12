import app from './app.js';
import { validateEnv } from './config/env.config.js';
import { connectDB } from './config/db.config.js';
import { logger } from './config/logger.js';

const startServer = async () => {
  try {
    const config = validateEnv();
    config.warnings.forEach((msg) => logger.warning(msg));

    await connectDB(config.mongodbUri);

    app.listen(config.port, () => {
      logger.info(`Servidor ShipNow escuchando en el puerto ${config.port}`);
      logger.debug(`Entorno activo: ${config.nodeEnv}`);
    });
  } catch (error) {
    logger.fatal(`Falla crítica al iniciar el servidor: ${error.message}`);
    process.exit(1);
  }
};

startServer();