import express from 'express';
import { logger } from './config/logger.js';
import productRoutes from './routes/product.routes.js';
import userRoutes from './routes/user.routes.js';
import orderRoutes from './routes/order.routes.js';
import mockRoutes from './routes/mock.routes.js';
import loggerRoutes from './routes/logger.routes.js';
import healthRoutes from './routes/health.routes.js';
import { blockInternalEndpointInProduction } from './middlewares/internal-routes.middleware.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.config.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  logger.http(`${req.method} ${req.originalUrl}`);
  next();
});

app.use('/api/health', healthRoutes);
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/mocks', blockInternalEndpointInProduction('módulo de mocks'), mockRoutes);
app.use('/api/logger-test', blockInternalEndpointInProduction('endpoint de logger'), loggerRoutes);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((req, res) => {
  logger.warning(`Ruta inexistente: ${req.method} ${req.originalUrl}`);
  return res.status(404).json({
    ok: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      type: 'NOT_FOUND',
      message: `No existe la ruta ${req.method} ${req.originalUrl}`,
      details: null,
    },
  });
});

app.use(errorMiddleware);

export default app;