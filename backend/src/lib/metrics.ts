/**
 * Metrics utility using plugin registry
 */

import { pluginRegistry } from './plugins/registry';

export class Metrics {
  recordCounter(name: string, value: number = 1, labels?: Record<string, string>): void {
    const adapter = pluginRegistry.getMetricsAdapter();
    adapter?.recordCounter(name, value, labels);
  }

  recordGauge(name: string, value: number, labels?: Record<string, string>): void {
    const adapter = pluginRegistry.getMetricsAdapter();
    adapter?.recordGauge(name, value, labels);
  }

  recordHistogram(name: string, value: number, labels?: Record<string, string>): void {
    const adapter = pluginRegistry.getMetricsAdapter();
    adapter?.recordHistogram(name, value, labels);
  }

  recordTiming(name: string, durationMs: number, labels?: Record<string, string>): void {
    const adapter = pluginRegistry.getMetricsAdapter();
    adapter?.recordTiming(name, durationMs, labels);
  }

  // Helper for timing operations
  startTimer(name: string, labels?: Record<string, string>): () => void {
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      this.recordTiming(name, duration, labels);
    };
  }

  async flush(): Promise<void> {
    const adapter = pluginRegistry.getMetricsAdapter();
    await adapter?.flush();
  }
}

// Export singleton
export const metrics = new Metrics();

// Common metric names
export const MetricNames = {
  SIMULATION_DURATION: 'simulation.duration',
  SIMULATION_SUCCESS: 'simulation.success',
  SIMULATION_FAILURE: 'simulation.failure',
  API_REQUEST: 'api.request',
  API_ERROR: 'api.error',
  EXPORT_CREATED: 'export.created',
  EXPORT_COMPLETED: 'export.completed',
  PROJECT_CREATED: 'project.created',
  SCENARIO_CREATED: 'scenario.created',
} as const;
