/**
 * Plugin Registry for managing adapters and extensions
 */

import {
  IExportAdapter,
  INotificationAdapter,
  IMetricsAdapter,
  IStorageAdapter,
  IAIAdapter,
} from '../adapters';
import { CSVExportAdapter } from '../adapters/csv-export.adapter';
import { JSONExportAdapter } from '../adapters/json-export.adapter';
import { ConsoleNotificationAdapter } from '../adapters/console-notification.adapter';
import { MemoryMetricsAdapter } from '../adapters/memory-metrics.adapter';

class PluginRegistry {
  private exportAdapters = new Map<string, IExportAdapter>();
  private notificationAdapters = new Map<string, INotificationAdapter>();
  private metricsAdapters = new Map<string, IMetricsAdapter>();
  private storageAdapters = new Map<string, IStorageAdapter>();
  private aiAdapters = new Map<string, IAIAdapter>();

  // Active adapter instances
  private activeMetricsAdapter?: IMetricsAdapter;

  constructor() {
    // Register default adapters
    this.registerDefaultAdapters();
  }

  private registerDefaultAdapters() {
    // Export adapters
    this.registerExportAdapter(new CSVExportAdapter());
    this.registerExportAdapter(new JSONExportAdapter());

    // Notification adapters
    this.registerNotificationAdapter(new ConsoleNotificationAdapter());

    // Metrics adapter
    const metricsAdapter = new MemoryMetricsAdapter();
    this.registerMetricsAdapter(metricsAdapter);
    this.activeMetricsAdapter = metricsAdapter;
  }

  // Export Adapters
  registerExportAdapter(adapter: IExportAdapter): void {
    this.exportAdapters.set(adapter.format, adapter);
  }

  getExportAdapter(format: string): IExportAdapter | undefined {
    return this.exportAdapters.get(format);
  }

  listExportAdapters(): IExportAdapter[] {
    return Array.from(this.exportAdapters.values());
  }

  // Notification Adapters
  registerNotificationAdapter(adapter: INotificationAdapter): void {
    this.notificationAdapters.set(adapter.channel, adapter);
  }

  getNotificationAdapter(channel: string): INotificationAdapter | undefined {
    return this.notificationAdapters.get(channel);
  }

  listNotificationAdapters(): INotificationAdapter[] {
    return Array.from(this.notificationAdapters.values());
  }

  // Metrics Adapters
  registerMetricsAdapter(adapter: IMetricsAdapter): void {
    this.metricsAdapters.set(adapter.name, adapter);
  }

  getMetricsAdapter(): IMetricsAdapter | undefined {
    return this.activeMetricsAdapter;
  }

  setActiveMetricsAdapter(name: string): boolean {
    const adapter = this.metricsAdapters.get(name);
    if (adapter) {
      this.activeMetricsAdapter = adapter;
      return true;
    }
    return false;
  }

  // Storage Adapters
  registerStorageAdapter(adapter: IStorageAdapter): void {
    this.storageAdapters.set(adapter.name, adapter);
  }

  getStorageAdapter(name: string): IStorageAdapter | undefined {
    return this.storageAdapters.get(name);
  }

  // AI Adapters
  registerAIAdapter(adapter: IAIAdapter): void {
    this.aiAdapters.set(adapter.provider, adapter);
  }

  getAIAdapter(provider: string): IAIAdapter | undefined {
    return this.aiAdapters.get(provider);
  }
}

// Export singleton instance
export const pluginRegistry = new PluginRegistry();
