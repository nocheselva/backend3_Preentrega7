import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/', (_req, res) => {
  const dbReadyState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const isHealthy = dbReadyState === 1;

  return res.status(isHealthy ? 200 : 503).json({
    ok: isHealthy,
    status: isHealthy ? 'up' : 'degraded',
    service: 'shipnow-api',
    environment: process.env.NODE_ENV || 'development',
    dbStatus: dbStatusMap[dbReadyState] || 'unknown',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;