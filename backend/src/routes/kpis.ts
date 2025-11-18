/**
 * KPI Definition routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { expressionEngine } from '../lib/expression-engine';
import { ApiResponse } from '../types';

const createKpiSchema = z.object({
  projectId: z.string().uuid(),
  key: z.string().min(1).max(100),
  formulaExpression: z.string().min(1),
  metaJson: z.record(z.any()).optional(),
});

const updateKpiSchema = z.object({
  key: z.string().min(1).max(100).optional(),
  formulaExpression: z.string().min(1).optional(),
  metaJson: z.record(z.any()).optional(),
});

export async function kpiRoutes(fastify: FastifyInstance) {
  // List KPIs for a project
  fastify.get<{ Params: { projectId: string } }>('/projects/:projectId/kpis', async (request, reply) => {
    try {
      const kpis = await prisma.kpiDefinition.findMany({
        where: { projectId: request.params.projectId },
        orderBy: { createdAt: 'asc' },
      });

      return { success: true, data: kpis } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Create KPI definition
  fastify.post<{ Body: unknown }>('/kpis', async (request, reply) => {
    try {
      const body = createKpiSchema.parse(request.body);

      // Validate formula syntax
      const validation = expressionEngine.validate(body.formulaExpression);
      if (!validation.valid) {
        reply.code(400);
        return { success: false, error: `Invalid formula: ${validation.error}` } as ApiResponse;
      }

      const kpi = await prisma.kpiDefinition.create({
        data: body,
      });

      reply.code(201);
      return { success: true, data: kpi } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Update KPI definition
  fastify.patch<{ Params: { id: string }; Body: unknown }>('/kpis/:id', async (request, reply) => {
    try {
      const body = updateKpiSchema.parse(request.body);

      // Validate formula if provided
      if (body.formulaExpression) {
        const validation = expressionEngine.validate(body.formulaExpression);
        if (!validation.valid) {
          reply.code(400);
          return { success: false, error: `Invalid formula: ${validation.error}` } as ApiResponse;
        }
      }

      const kpi = await prisma.kpiDefinition.update({
        where: { id: request.params.id },
        data: body,
      });

      return { success: true, data: kpi } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Delete KPI definition
  fastify.delete<{ Params: { id: string } }>('/kpis/:id', async (request, reply) => {
    try {
      await prisma.kpiDefinition.delete({
        where: { id: request.params.id },
      });

      return { success: true } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Validate formula
  fastify.post<{ Body: { formula: string } }>('/kpis/validate', async (request, reply) => {
    try {
      const { formula } = request.body;

      if (!formula) {
        reply.code(400);
        return { success: false, error: 'Formula is required' } as ApiResponse;
      }

      const validation = expressionEngine.validate(formula);
      const variables = expressionEngine.extractVariables(formula);

      return {
        success: true,
        data: {
          valid: validation.valid,
          error: validation.error,
          variables,
        },
      } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
