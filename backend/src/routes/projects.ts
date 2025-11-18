/**
 * Project routes
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { ApiResponse } from '../types';

const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
});

export async function projectRoutes(fastify: FastifyInstance) {
  // List all projects
  fastify.get('/projects', async (request, reply) => {
    try {
      const projects = await prisma.project.findMany({
        include: {
          _count: {
            select: {
              kpiDefinitions: true,
              scenarios: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return { success: true, data: projects } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Get project by ID
  fastify.get<{ Params: { id: string } }>('/projects/:id', async (request, reply) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: request.params.id },
        include: {
          kpiDefinitions: true,
          scenarios: {
            include: {
              _count: {
                select: {
                  simulationRuns: true,
                },
              },
            },
          },
        },
      });

      if (!project) {
        reply.code(404);
        return { success: false, error: 'Project not found' } as ApiResponse;
      }

      return { success: true, data: project } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Create project
  fastify.post<{ Body: unknown }>('/projects', async (request, reply) => {
    try {
      const body = createProjectSchema.parse(request.body);

      const project = await prisma.project.create({
        data: body,
      });

      reply.code(201);
      return { success: true, data: project } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Update project
  fastify.patch<{ Params: { id: string }; Body: unknown }>('/projects/:id', async (request, reply) => {
    try {
      const body = updateProjectSchema.parse(request.body);

      const project = await prisma.project.update({
        where: { id: request.params.id },
        data: body,
      });

      return { success: true, data: project } as ApiResponse;
    } catch (error) {
      if (error instanceof z.ZodError) {
        reply.code(400);
        return { success: false, error: error.errors[0].message } as ApiResponse;
      }

      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });

  // Delete project
  fastify.delete<{ Params: { id: string } }>('/projects/:id', async (request, reply) => {
    try {
      await prisma.project.delete({
        where: { id: request.params.id },
      });

      return { success: true } as ApiResponse;
    } catch (error) {
      reply.code(500);
      return { success: false, error: (error as Error).message } as ApiResponse;
    }
  });
}
