# Integration Recipes

This document provides practical recipes for integrating the KPI Scenario Simulator with other systems in a larger ecosystem.

## Table of Contents

1. [Webhook Integration](#webhook-integration)
2. [Notification System Integration](#notification-system-integration)
3. [Authentication & Authorization](#authentication--authorization)
4. [Data Warehouse Integration](#data-warehouse-integration)
5. [AI Agent Integration](#ai-agent-integration)
6. [Custom Export Adapters](#custom-export-adapters)
7. [Metrics & Monitoring](#metrics--monitoring)

---

## Webhook Integration

### Scenario: Send webhooks when simulations complete

```typescript
// backend/src/services/webhook.service.ts
import { eventBus } from '../lib/events';
import { INotificationAdapter } from '../lib/adapters';

class WebhookNotificationAdapter implements INotificationAdapter {
  name = 'webhook-notification';
  channel = 'webhook' as const;

  constructor(private webhookUrl: string) {}

  supports(channel: string): boolean {
    return channel === 'webhook';
  }

  async send(notification: Notification): Promise<NotificationResult> {
    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data,
          timestamp: new Date().toISOString(),
        }),
      });

      return {
        success: response.ok,
        messageId: response.headers.get('x-message-id') || undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }
}

// Register the adapter
import { pluginRegistry } from '../lib/plugins/registry';
const webhookAdapter = new WebhookNotificationAdapter(process.env.WEBHOOK_URL!);
pluginRegistry.registerNotificationAdapter(webhookAdapter);

// Send notification on simulation complete
eventBus.on('simulation.completed', async (event) => {
  const adapter = pluginRegistry.getNotificationAdapter('webhook');
  await adapter?.send({
    type: 'simulation_complete',
    title: 'Simulation Complete',
    message: `Simulation ${event.data.simulationId} completed successfully`,
    data: event.data,
  });
});
```

---

## Notification System Integration

### Scenario: Send Slack notifications for important events

```typescript
// backend/src/adapters/slack-notification.adapter.ts
import { INotificationAdapter, Notification, NotificationResult } from '../lib/adapters';

export class SlackNotificationAdapter implements INotificationAdapter {
  name = 'slack-notification';
  channel = 'slack' as const;

  constructor(private webhookUrl: string) {}

  supports(channel: string): boolean {
    return channel === 'slack';
  }

  async send(notification: Notification): Promise<NotificationResult> {
    const color = this.getColorForPriority(notification.priority);

    const slackMessage = {
      attachments: [
        {
          color,
          title: notification.title,
          text: notification.message,
          fields: this.formatDataAsFields(notification.data),
          footer: 'KPI Simulator',
          ts: Math.floor(Date.now() / 1000),
        },
      ],
    };

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slackMessage),
      });

      return { success: response.ok };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  private getColorForPriority(priority?: string): string {
    switch (priority) {
      case 'urgent': return 'danger';
      case 'high': return 'warning';
      default: return 'good';
    }
  }

  private formatDataAsFields(data?: Record<string, any>): any[] {
    if (!data) return [];
    return Object.entries(data).map(([key, value]) => ({
      title: key,
      value: String(value),
      short: true,
    }));
  }
}

// Usage
import { pluginRegistry } from '../lib/plugins/registry';
const slackAdapter = new SlackNotificationAdapter(process.env.SLACK_WEBHOOK_URL!);
pluginRegistry.registerNotificationAdapter(slackAdapter);
```

---

## Authentication & Authorization

### Scenario: Add JWT authentication to APIs

```typescript
// backend/src/lib/auth.ts
import { FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'user';
}

export async function authenticateRequest(request: FastifyRequest): Promise<AuthUser | null> {
  const token = request.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser;
    return decoded;
  } catch (error) {
    return null;
  }
}

// Add to routes
fastify.addHook('preHandler', async (request, reply) => {
  const user = await authenticateRequest(request);
  if (!user && !request.url.startsWith('/public')) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
  request.user = user;
});

// Update Prisma schema to track users
model AuditLog {
  // ... existing fields
  userId     String?  // Now can be populated
}

// Update routes to capture user context
await prisma.auditLog.create({
  data: {
    entityType: 'project',
    entityId: project.id,
    action: 'created',
    userId: request.user?.id,
  },
});
```

---

## Data Warehouse Integration

### Scenario: Stream simulation results to BigQuery/Snowflake

```typescript
// backend/src/services/warehouse.service.ts
import { eventBus } from '../lib/events';

class DataWarehouseService {
  async streamSimulationResult(simulationRun: SimulationRun) {
    const result = simulationRun.resultJson as SimulationResult;

    // Flatten time-series data for warehouse
    const rows = result.timestamps.map((timestamp, index) => {
      const row: any = {
        simulation_id: simulationRun.id,
        scenario_id: simulationRun.scenarioId,
        timestamp,
        created_at: simulationRun.createdAt,
      };

      // Add all KPI values
      for (const [kpi, values] of Object.entries(result.kpis)) {
        row[kpi] = values[index];
      }

      return row;
    });

    // Send to warehouse (example with BigQuery)
    await this.bigQueryClient.insert('simulations', rows);
  }
}

// Hook into simulation completion
eventBus.on('simulation.completed', async (event) => {
  const run = await prisma.simulationRun.findUnique({
    where: { id: event.data.simulationId },
  });
  if (run) {
    await warehouseService.streamSimulationResult(run);
  }
});
```

---

## AI Agent Integration

### Scenario: Let AI agents create and run simulations programmatically

```typescript
// backend/src/services/ai-agent.service.ts
import { prisma } from '../lib/db';
import { simulationRunner } from '../lib/simulation-runner';

export class AIAgentService {
  /**
   * Create a project from natural language description
   */
  async createProjectFromDescription(description: string): Promise<Project> {
    // Use LLM to generate KPI model
    const suggestion = await llmHelper.suggestKpiModel(description);

    // Create project
    const project = await prisma.project.create({
      data: {
        name: `AI Generated: ${description.slice(0, 50)}`,
        description,
        tags: ['ai-generated'],
      },
    });

    // Create KPIs
    for (const kpi of suggestion.kpis) {
      await prisma.kpiDefinition.create({
        data: {
          projectId: project.id,
          key: kpi.key,
          formulaExpression: kpi.formula,
          metaJson: {
            description: kpi.description,
            displayName: kpi.displayName,
          },
        },
      });
    }

    return project;
  }

  /**
   * Run batch simulations for optimization
   */
  async runOptimizationBatch(
    scenarioId: string,
    parameterRanges: Record<string, [number, number]>,
    steps: number
  ): Promise<SimulationRun[]> {
    const scenario = await prisma.scenario.findUnique({
      where: { id: scenarioId },
      include: { project: { include: { kpiDefinitions: true } } },
    });

    if (!scenario) throw new Error('Scenario not found');

    const results: SimulationRun[] = [];

    // Generate parameter combinations
    const combinations = this.generateParameterCombinations(parameterRanges, steps);

    for (const params of combinations) {
      const run = await prisma.simulationRun.create({
        data: { scenarioId, startedAt: new Date() },
      });

      const formulas = scenario.project.kpiDefinitions.map((kpi) => ({
        key: kpi.key,
        formula: kpi.formulaExpression,
      }));

      const result = await simulationRunner.run(formulas, {
        ...(scenario.parametersJson as any),
        constants: { ...(scenario.parametersJson as any).constants, ...params },
      });

      await prisma.simulationRun.update({
        where: { id: run.id },
        data: {
          finishedAt: new Date(),
          resultJson: result as any,
        },
      });

      results.push(run);
    }

    return results;
  }

  private generateParameterCombinations(
    ranges: Record<string, [number, number]>,
    steps: number
  ): Record<string, number>[] {
    // Grid search implementation
    const keys = Object.keys(ranges);
    const combinations: Record<string, number>[] = [];

    function recurse(index: number, current: Record<string, number>) {
      if (index === keys.length) {
        combinations.push({ ...current });
        return;
      }

      const key = keys[index];
      const [min, max] = ranges[key];
      const stepSize = (max - min) / (steps - 1);

      for (let i = 0; i < steps; i++) {
        current[key] = min + stepSize * i;
        recurse(index + 1, current);
      }
    }

    recurse(0, {});
    return combinations;
  }
}
```

---

## Custom Export Adapters

### Scenario: Create Excel export with formatting

```typescript
// backend/src/adapters/excel-export.adapter.ts
import { IExportAdapter, ExportData, ExportResult } from '../lib/adapters';
import * as ExcelJS from 'exceljs';

export class ExcelExportAdapter implements IExportAdapter {
  name = 'excel-export';
  format = 'excel' as const;

  supports(format: string): boolean {
    return format === 'excel' || format === 'xlsx';
  }

  async export(data: ExportData): Promise<ExportResult> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Simulation Results');

    // Add header row
    const headers = ['Timestamp', ...Object.keys(data.kpis)];
    worksheet.addRow(headers);

    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F81BD' },
    };

    // Add data rows
    data.timestamps.forEach((timestamp, i) => {
      const row = [timestamp, ...Object.values(data.kpis).map((vals) => vals[i])];
      worksheet.addRow(row);
    });

    // Auto-fit columns
    worksheet.columns.forEach((column) => {
      column.width = 15;
    });

    // Add charts if needed
    // ...

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return {
      data: Buffer.from(buffer),
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `simulation-export-${Date.now()}.xlsx`,
      size: buffer.byteLength,
    };
  }
}

// Register
import { pluginRegistry } from '../lib/plugins/registry';
pluginRegistry.registerExportAdapter(new ExcelExportAdapter());
```

---

## Metrics & Monitoring

### Scenario: Export metrics to Prometheus

```typescript
// backend/src/adapters/prometheus-metrics.adapter.ts
import { IMetricsAdapter } from '../lib/adapters';
import client from 'prom-client';

export class PrometheusMetricsAdapter implements IMetricsAdapter {
  name = 'prometheus-metrics';
  private registry: client.Registry;
  private counters = new Map<string, client.Counter>();
  private gauges = new Map<string, client.Gauge>();
  private histograms = new Map<string, client.Histogram>();

  constructor() {
    this.registry = new client.Registry();
    client.collectDefaultMetrics({ register: this.registry });
  }

  recordCounter(name: string, value: number, labels?: Record<string, string>): void {
    let counter = this.counters.get(name);
    if (!counter) {
      counter = new client.Counter({
        name,
        help: name,
        labelNames: labels ? Object.keys(labels) : [],
        registers: [this.registry],
      });
      this.counters.set(name, counter);
    }
    counter.inc(labels || {}, value);
  }

  recordGauge(name: string, value: number, labels?: Record<string, string>): void {
    let gauge = this.gauges.get(name);
    if (!gauge) {
      gauge = new client.Gauge({
        name,
        help: name,
        labelNames: labels ? Object.keys(labels) : [],
        registers: [this.registry],
      });
      this.gauges.set(name, gauge);
    }
    gauge.set(labels || {}, value);
  }

  recordHistogram(name: string, value: number, labels?: Record<string, string>): void {
    let histogram = this.histograms.get(name);
    if (!histogram) {
      histogram = new client.Histogram({
        name,
        help: name,
        labelNames: labels ? Object.keys(labels) : [],
        registers: [this.registry],
      });
      this.histograms.set(name, histogram);
    }
    histogram.observe(labels || {}, value);
  }

  recordTiming(name: string, durationMs: number, labels?: Record<string, string>): void {
    this.recordHistogram(`${name}_duration_ms`, durationMs, labels);
  }

  async flush(): Promise<void> {
    // Prometheus pulls metrics, so no flush needed
  }

  getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}

// Expose metrics endpoint
fastify.get('/metrics', async (request, reply) => {
  const adapter = pluginRegistry.getMetricsAdapter() as PrometheusMetricsAdapter;
  if (adapter && 'getMetrics' in adapter) {
    const metrics = await adapter.getMetrics();
    reply.type('text/plain').send(metrics);
  } else {
    reply.send({ error: 'Prometheus metrics not configured' });
  }
});
```

---

## Best Practices

1. **Use the Plugin Registry**: Always register adapters through the plugin registry for consistency
2. **Event-Driven**: Subscribe to domain events for loose coupling
3. **Async Processing**: Use background jobs for expensive operations (exports, AI generation)
4. **Error Handling**: Implement proper error handling in all adapters
5. **Logging**: Use structured logging with context for debugging
6. **Metrics**: Record metrics for all integrations to monitor health
7. **Idempotency**: Make integration operations idempotent where possible
8. **Retries**: Implement retry logic with exponential backoff for external calls
9. **Configuration**: Use environment variables for all integration endpoints
10. **Testing**: Write integration tests for all adapters

## Next Steps

For more advanced integrations, see:
- [API Documentation](../README.md#api-reference)
- [Architecture Notes](../README.md#architecture-notes)
- [Phase 3 Overview](./PHASE3_OVERVIEW.md)
