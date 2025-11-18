/**
 * Scenario routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { simulationRunner } from '../lib/simulation-runner';
import { llmHelper } from '../services/llm-helper';
import { ApiResponse } from '../types';

const createScenarioSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(255),
  descriptionMarkdown: z.string().optional(),
  parametersJson: z.record(z.any()),
});

const updateScenarioSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  descriptionMarkdown: z.string().optional(),
  parametersJson: z.record(z.any()).optional(),
});

export async function scenarioRoutes(fastify: FastifyInstance) {
  // List scenarios for a project
  fastify.get<{ Params: { projectId: string } }>('/projects/:projectId/scenarios', async (request, reply) => {
    try {
      const scenarios = await prisma.scenario.findMany({
        where: { projectId: request.params.projectId },
        include: {
          _count: {
            select: {
              simulationRuns: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return { success: true, data: scenarios } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Get scenario by ID
  fastify.get<{ Params: { id: string } }>('/scenarios/:id', async (request, reply) => {
    try {
      const scenario = await prisma.scenario.findUnique({
        where: { id: request.params.id },
        include: {
          project: {
            include: {
              kpiDefinitions: true,
            },
          },
          simulationRuns: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!scenario) {
        reply.code(404);
        return { success: false, error: 'Scenario not found' } as ApiResponse;
      }

      return { success: true, data: scenario } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Create scenario
  fastify.post<{ Body: unknown }>('/scenarios', async (request, reply) => {
    try {
      const body = createScenarioSchema.parse(request.body);

      const scenario = await prisma.scenario.create({
        data: body,
      });

      reply.code(201);
      return { success: true, data: scenario } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Update scenario
  fastify.patch<{ Params: { id: string }; Body: unknown }>('/scenarios/:id', async (request, reply) => {
    try {
      const body = updateScenarioSchema.parse(request.body);

      const scenario = await prisma.scenario.update({
        where: { id: request.params.id },
        data: body,
      });

      return { success: true, data: scenario } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Delete scenario
  fastify.delete<{ Params: { id: string } }>('/scenarios/:id', async (request, reply) => {
    try {
      await prisma.scenario.delete({
        where: { id: request.params.id },
      });

      return { success: true } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Run simulation for a scenario
  fastify.post<{ Params: { id: string } }>('/scenarios/:id/simulate', async (request, reply) => {
    try {
      const scenario = await prisma.scenario.findUnique({
        where: { id: request.params.id },
        include: {
          project: {
            include: {
              kpiDefinitions: true,
            },
          },
        },
      });

      if (!scenario) {
        reply.code(404);
        return { success: false, error: 'Scenario not found' } as ApiResponse;
      }

      // Create simulation run record
      const run = await prisma.simulationRun.create({
        data: {
          scenarioId: scenario.id,
          startedAt: new Date(),
        },
      });

      try {
        // Prepare formulas from KPI definitions
        const formulas = scenario.project.kpiDefinitions.map((kpi) => ({
          key: kpi.key,
          formula: kpi.formulaExpression,
          description: (kpi.metaJson as any)?.description || kpi.key,
        }));

        // Run simulation
        const result = await simulationRunner.run(formulas, scenario.parametersJson as any);

        // Update run with results
        const updatedRun = await prisma.simulationRun.update({
          where: { id: run.id },
          data: {
            finishedAt: new Date(),
            resultJson: result as any,
          },
        });

        return { success: true, data: updatedRun } as ApiResponse;
      } catch (error) {
        // Update run with error
        await prisma.simulationRun.update({
          where: { id: run.id },
          data: {
            finishedAt: new Date(),
            resultJson: {
              error: (error as Error).message,
            } as any,
          },
        });

        throw error;
      }
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Suggest scenario using LLM
  fastify.post<{ Body: { description: string; projectId?: string } }>('/scenarios/suggest', async (request, reply) => {
    try {
      const { description, projectId } = request.body;

      if (!description) {
        reply.code(400);
        return { success: false, error: 'Description is required' } as ApiResponse;
      }

      const suggestion = await llmHelper.suggestKpiModel(description);

      return { success: true, data: suggestion } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
