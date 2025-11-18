/**
 * Export routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { ApiResponse } from '../types';
import { pluginRegistry } from '../lib/plugins/registry';
import { logger } from '../lib/logger';
import { metrics, MetricNames } from '../lib/metrics';

const createExportSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  format: z.enum(['CSV', 'EXCEL', 'JSON', 'PDF']),
  configJson: z.object({
    scenarioId: z.string().uuid().optional(),
    simulationRunId: z.string().uuid().optional(),
    kpiKeys: z.array(z.string()).optional(),
    startIndex: z.number().optional(),
    endIndex: z.number().optional(),
  }),
});

export async function exportRoutes(fastify: FastifyInstance) {
  // Create export
  fastify.post<{ Body: unknown }>('/exports', async (request, reply) => {
    try {
      const body = createExportSchema.parse(request.body);

      const exportRecord = await prisma.export.create({
        data: {
          name: body.name,
          description: body.description,
          format: body.format,
          status: 'PENDING',
          configJson: body.configJson,
        },
      });

      logger.info('Export created', { exportId: exportRecord.id });
      metrics.recordCounter(MetricNames.EXPORT_CREATED, 1, { format: body.format });

      // Process export asynchronously
      processExport(exportRecord.id).catch((error) => {
        logger.error('Export processing failed', error, { exportId: exportRecord.id });
      });

      reply.code(201);
      return { success: true, data: exportRecord } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Get export by ID
  fastify.get<{ Params: { id: string } }>('/exports/:id', async (request, reply) => {
    try {
      const exportRecord = await prisma.export.findUnique({
        where: { id: request.params.id },
      });

      if (!exportRecord) {
        reply.code(404);
        return { success: false, error: 'Export not found' } as ApiResponse;
      }

      return { success: true, data: exportRecord } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // List exports
  fastify.get('/exports', async (request, reply) => {
    try {
      const exports = await prisma.export.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      return { success: true, data: exports } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Download export file
  fastify.get<{ Params: { id: string } }>('/exports/:id/download', async (request, reply) => {
    try {
      const exportRecord = await prisma.export.findUnique({
        where: { id: request.params.id },
      });

      if (!exportRecord) {
        reply.code(404);
        return { success: false, error: 'Export not found' } as ApiResponse;
      }

      if (exportRecord.status !== 'COMPLETED' || !exportRecord.fileUrl) {
        reply.code(400);
        return { success: false, error: 'Export not ready' } as ApiResponse;
      }

      // In production, would redirect to S3 URL or stream file
      // For now, return the fileUrl
      return { success: true, data: { fileUrl: exportRecord.fileUrl } } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}

// Background export processing
async function processExport(exportId: string): Promise<void> {
  const endTimer = metrics.startTimer('export.processing');

  try {
    const exportRecord = await prisma.export.findUnique({
      where: { id: exportId },
    });

    if (!exportRecord) {
      throw new Error('Export record not found');
    }

    // Update status to PROCESSING
    await prisma.export.update({
      where: { id: exportId },
      data: { status: 'PROCESSING' },
    });

    const config = exportRecord.configJson as any;

    // Fetch simulation data
    let simulationData;
    if (config.simulationRunId) {
      const run = await prisma.simulationRun.findUnique({
        where: { id: config.simulationRunId },
      });
      simulationData = run?.resultJson;
    } else if (config.scenarioId) {
      const runs = await prisma.simulationRun.findMany({
        where: { scenarioId: config.scenarioId },
        orderBy: { createdAt: 'desc' },
        take: 1,
      });
      simulationData = runs[0]?.resultJson;
    }

    if (!simulationData) {
      throw new Error('No simulation data found');
    }

    // Get export adapter
    const format = exportRecord.format.toLowerCase();
    const adapter = pluginRegistry.getExportAdapter(format);

    if (!adapter) {
      throw new Error(`No export adapter for format: ${format}`);
    }

    // Perform export
    const result = await adapter.export({
      timestamps: (simulationData as any).timestamps,
      kpis: (simulationData as any).kpis,
      filters: {
        kpiKeys: config.kpiKeys,
        startIndex: config.startIndex,
        endIndex: config.endIndex,
      },
    });

    // In production, would upload to S3 and get URL
    const fileUrl = `/exports/${exportId}/${result.filename}`;

    // Update export with results
    await prisma.export.update({
      where: { id: exportId },
      data: {
        status: 'COMPLETED',
        fileUrl,
        fileSize: result.size,
        completedAt: new Date(),
      },
    });

    endTimer();
    logger.info('Export completed', { exportId, fileSize: result.size });
    metrics.recordCounter(MetricNames.EXPORT_COMPLETED, 1, { format });
  } catch (error) {
    logger.error('Export processing failed', error as Error, { exportId });

    await prisma.export.update({
      where: { id: exportId },
      data: {
        status: 'FAILED',
        error: (error as Error).message,
        completedAt: new Date(),
      },
    });

    throw error;
  }
}
