/**
 * In-Memory Metrics Adapter (for development/testing)
 */

import { IMetricsAdapter } from './index';

interface MetricValue {
  name: string;
  value: number;
  labels?: Record<string, string>;
  timestamp: Date;
  type: 'counter' | 'gauge' | 'histogram' | 'timing';
}

export class MemoryMetricsAdapter implements IMetricsAdapter {
  name = 'memory-metrics';
  private metrics: MetricValue[] = [];
  private maxSize = 10000;

  recordCounter(name: string, value: number, labels?: Record<string, string>): void {
    this.addMetric({ name, value, labels, timestamp: new Date(), type: 'counter' });
  }

  recordGauge(name: string, value: number, labels?: Record<string, string>): void {
    this.addMetric({ name, value, labels, timestamp: new Date(), type: 'gauge' });
  }

  recordHistogram(name: string, value: number, labels?: Record<string, string>): void {
    this.addMetric({ name, value, labels, timestamp: new Date(), type: 'histogram' });
  }

  recordTiming(name: string, durationMs: number, labels?: Record<string, string>): void {
    this.addMetric({ name, value: durationMs, labels, timestamp: new Date(), type: 'timing' });
  }

  async flush(): Promise<void> {
    // In production, would send to metrics service
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Metrics flush: ${this.metrics.length} metrics recorded`);
    }
  }

  private addMetric(metric: MetricValue): void {
    this.metrics.push(metric);

    // Prevent unbounded growth
    if (this.metrics.length > this.maxSize) {
      this.metrics = this.metrics.slice(-this.maxSize);
    }
  }

  // Utility methods for testing/debugging
  getMetrics(): MetricValue[] {
    return [...this.metrics];
  }

  getMetricsByName(name: string): MetricValue[] {
    return this.metrics.filter((m) => m.name === name);
  }

  clear(): void {
    this.metrics = [];
  }
}
