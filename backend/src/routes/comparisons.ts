/**
 * Simulation Comparison routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { ApiResponse } from '../types';
import { logger } from '../lib/logger';

const createComparisonSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  scenarioIds: z.array(z.string().uuid()).min(2),
  configJson: z.record(z.any()).optional(),
});

export async function comparisonRoutes(fastify: FastifyInstance) {
  // Create comparison
  fastify.post<{ Body: unknown }>('/comparisons', async (request, reply) => {
    try {
      const body = createComparisonSchema.parse(request.body);

      // Verify all scenarios exist
      const scenarios = await prisma.scenario.findMany({
        where: { id: { in: body.scenarioIds } },
      });

      if (scenarios.length !== body.scenarioIds.length) {
        reply.code(400);
        return { success: false, error: 'One or more scenarios not found' } as ApiResponse;
      }

      const comparison = await prisma.simulationComparison.create({
        data: {
          name: body.name,
          description: body.description,
          scenarioIds: body.scenarioIds,
          configJson: body.configJson || {},
        },
      });

      logger.info('Comparison created', { comparisonId: comparison.id });

      reply.code(201);
      return { success: true, data: comparison } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Get comparison by ID with full data
  fastify.get<{ Params: { id: string } }>('/comparisons/:id', async (request, reply) => {
    try {
      const comparison = await prisma.simulationComparison.findUnique({
        where: { id: request.params.id },
      });

      if (!comparison) {
        reply.code(404);
        return { success: false, error: 'Comparison not found' } as ApiResponse;
      }

      // Fetch scenarios with their latest simulation runs
      const scenarios = await prisma.scenario.findMany({
        where: { id: { in: comparison.scenarioIds } },
        include: {
          project: {
            include: {
              kpiDefinitions: true,
            },
          },
          simulationRuns: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      const comparisonData = {
        ...comparison,
        scenarios,
      };

      return { success: true, data: comparisonData } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // List all comparisons
  fastify.get('/comparisons', async (request, reply) => {
    try {
      const comparisons = await prisma.simulationComparison.findMany({
        orderBy: { createdAt: 'desc' },
      });

      return { success: true, data: comparisons } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Delete comparison
  fastify.delete<{ Params: { id: string } }>('/comparisons/:id', async (request, reply) => {
    try {
      await prisma.simulationComparison.delete({
        where: { id: request.params.id },
      });

      return { success: true } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
