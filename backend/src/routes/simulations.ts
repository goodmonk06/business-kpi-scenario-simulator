/**
 * Simulation run routes
 */

import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/db';
import { ApiResponse } from '../types';

export async function simulationRoutes(fastify: FastifyInstance) {
  // Get simulation run by ID
  fastify.get<{ Params: { id: string } }>('/simulations/:id', async (request, reply) => {
    try {
      const simulation = await prisma.simulationRun.findUnique({
        where: { id: request.params.id },
        include: {
          scenario: {
            include: {
              project: {
                include: {
                  kpiDefinitions: true,
                },
              },
            },
          },
        },
      });

      if (!simulation) {
        reply.code(404);
        return { success: false, error: 'Simulation not found' } as ApiResponse;
      }

      return { success: true, data: simulation } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // List simulations for a scenario
  fastify.get<{ Params: { scenarioId: string } }>('/scenarios/:scenarioId/simulations', async (request, reply) => {
    try {
      const simulations = await prisma.simulationRun.findMany({
        where: { scenarioId: request.params.scenarioId },
        orderBy: { createdAt: 'desc' },
      });

      return { success: true, data: simulations } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Delete simulation run
  fastify.delete<{ Params: { id: string } }>('/simulations/:id', async (request, reply) => {
    try {
      await prisma.simulationRun.delete({
        where: { id: request.params.id },
      });

      return { success: true } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
