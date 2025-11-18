/**
 * Main server entry point
 */

import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { projectRoutes } from './routes/projects';
import { kpiRoutes } from './routes/kpis';
import { scenarioRoutes } from './routes/scenarios';
import { simulationRoutes } from './routes/simulations';
import { templateRoutes } from './routes/templates';
import { comparisonRoutes } from './routes/comparisons';
import { exportRoutes } from './routes/exports';
import { errorHandler } from './lib/error-handler';
import { logger } from './lib/logger';
import { metrics } from './lib/metrics';

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport:
        process.env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: {
                translateTime: 'HH:MM:ss Z',
                ignore: 'pid,hostname',
              },
            }
          : undefined,
    },
  });

  // Register error handler
  fastify.setErrorHandler(errorHandler);

  // Register CORS
  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Metrics endpoint
  fastify.get('/metrics', async () => {
    return { status: 'ok', message: 'Metrics endpoint (implement Prometheus export here)' };
  });

  // Register core routes
  await fastify.register(projectRoutes);
  await fastify.register(kpiRoutes);
  await fastify.register(scenarioRoutes);
  await fastify.register(simulationRoutes);

  // Register new Phase 3 routes
  await fastify.register(templateRoutes);
  await fastify.register(comparisonRoutes);
  await fastify.register(exportRoutes);

  // Start server
  try {
    await fastify.listen({ port: PORT, host: HOST });
    logger.info(`Server ready at http://${HOST}:${PORT}`);
    console.log(`🚀 Server ready at http://${HOST}:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    logger.error('Failed to start server', err as Error);
    process.exit(1);
  }

  // Graceful shutdown
  const signals = ['SIGINT', 'SIGTERM'];
  signals.forEach((signal) => {
    process.on(signal, async () => {
      logger.info(`${signal} received, shutting down gracefully...`);
      console.log(`\n${signal} received, shutting down gracefully...`);

      // Flush metrics before shutdown
      await metrics.flush();

      await fastify.close();
      process.exit(0);
    });
  });
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
