/**
 * Project Template routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { ApiResponse } from '../types';
import { logger } from '../lib/logger';
import { metrics, MetricNames } from '../lib/metrics';

const createTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().min(1),
  category: z.enum(['SAAS', 'MARKETPLACE', 'ECOMMERCE', 'FINTECH', 'HEALTHCARE', 'CUSTOM']),
  tags: z.array(z.string()).optional(),
  kpiDefinitionsJson: z.record(z.any()),
  scenarioTemplatesJson: z.record(z.any()).optional(),
  metaJson: z.record(z.any()).optional(),
  isPublic: z.boolean().optional(),
});

const instantiateTemplateSchema = z.object({
  templateId: z.string().uuid(),
  projectName: z.string().min(1).max(255),
  projectDescription: z.string().optional(),
});

export async function templateRoutes(fastify: FastifyInstance) {
  // List project templates
  fastify.get('/templates/projects', async (request, reply) => {
    try {
      const templates = await prisma.projectTemplate.findMany({
        where: { isPublic: true },
        orderBy: [
          { usageCount: 'desc' },
          { createdAt: 'desc' },
        ],
      });

      return { success: true, data: templates } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Get template by ID
  fastify.get<{ Params: { id: string } }>('/templates/projects/:id', async (request, reply) => {
    try {
      const template = await prisma.projectTemplate.findUnique({
        where: { id: request.params.id },
      });

      if (!template) {
        reply.code(404);
        return { success: false, error: 'Template not found' } as ApiResponse;
      }

      return { success: true, data: template } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Create project template
  fastify.post<{ Body: unknown }>('/templates/projects', async (request, reply) => {
    try {
      const body = createTemplateSchema.parse(request.body);

      const template = await prisma.projectTemplate.create({
        data: body,
      });

      logger.info('Project template created', { templateId: template.id });

      reply.code(201);
      return { success: true, data: template } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Instantiate template as project
  fastify.post<{ Body: unknown }>('/templates/projects/instantiate', async (request, reply) => {
    try {
      const body = instantiateTemplateSchema.parse(request.body);
      const endTimer = metrics.startTimer('template.instantiate');

      // Get template
      const template = await prisma.projectTemplate.findUnique({
        where: { id: body.templateId },
      });

      if (!template) {
        reply.code(404);
        return { success: false, error: 'Template not found' } as ApiResponse;
      }

      // Create project from template
      const project = await prisma.project.create({
        data: {
          name: body.projectName,
          description: body.projectDescription || template.description,
          tags: template.tags,
        },
      });

      // Create KPI definitions from template
      const kpiDefs = template.kpiDefinitionsJson as any[];
      if (Array.isArray(kpiDefs)) {
        await prisma.kpiDefinition.createMany({
          data: kpiDefs.map((kpi: any) => ({
            projectId: project.id,
            key: kpi.key,
            formulaExpression: kpi.formulaExpression,
            metaJson: kpi.metaJson || {},
          })),
        });
      }

      // Create scenarios from template if available
      if (template.scenarioTemplatesJson) {
        const scenarios = template.scenarioTemplatesJson as any[];
        if (Array.isArray(scenarios)) {
          await prisma.scenario.createMany({
            data: scenarios.map((scenario: any) => ({
              projectId: project.id,
              name: scenario.name,
              descriptionMarkdown: scenario.descriptionMarkdown,
              parametersJson: scenario.parametersJson,
            })),
          });
        }
      }

      // Update usage count
      await prisma.projectTemplate.update({
        where: { id: template.id },
        data: { usageCount: { increment: 1 } },
      });

      // Fetch complete project with relations
      const completeProject = await prisma.project.findUnique({
        where: { id: project.id },
        include: {
          kpiDefinitions: true,
          scenarios: true,
        },
      });

      endTimer();
      logger.info('Project instantiated from template', {
        templateId: template.id,
        projectId: project.id,
      });
      metrics.recordCounter('template.instantiated', 1, { category: template.category });

      reply.code(201);
      return { success: true, data: completeProject } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // List templates by category
  fastify.get<{ Querystring: { category?: string } }>('/templates/projects/by-category', async (request, reply) => {
    try {
      const { category } = request.query;

      const templates = await prisma.projectTemplate.findMany({
        where: category ? { category: category as any, isPublic: true } : { isPublic: true },
        orderBy: { usageCount: 'desc' },
      });

      return { success: true, data: templates } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
