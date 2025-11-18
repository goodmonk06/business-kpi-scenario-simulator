import { describe, it, expect, beforeEach } from 'vitest';
import { pluginRegistry } from './registry';
import { CSVExportAdapter } from '../adapters/csv-export.adapter';
import { JSONExportAdapter } from '../adapters/json-export.adapter';

describe('PluginRegistry', () => {
  describe('Export Adapters', () => {
    it('should have default export adapters registered', () => {
      const csvAdapter = pluginRegistry.getExportAdapter('csv');
      expect(csvAdapter).toBeDefined();
      expect(csvAdapter?.name).toBe('csv-export');

      const jsonAdapter = pluginRegistry.getExportAdapter('json');
      expect(jsonAdapter).toBeDefined();
      expect(jsonAdapter?.name).toBe('json-export');
    });

    it('should list all export adapters', () => {
      const adapters = pluginRegistry.listExportAdapters();
      expect(adapters.length).toBeGreaterThanOrEqual(2);
      expect(adapters.some(a => a.format === 'csv')).toBe(true);
      expect(adapters.some(a => a.format === 'json')).toBe(true);
    });

    it('should register new export adapter', () => {
      const mockAdapter: any = {
        name: 'test-export',
        format: 'test',
        export: async () => ({} as any),
        supports: (format: string) => format === 'test',
      };

      pluginRegistry.registerExportAdapter(mockAdapter);
      const adapter = pluginRegistry.getExportAdapter('test');
      expect(adapter).toBe(mockAdapter);
    });
  });

  describe('Notification Adapters', () => {
    it('should have default notification adapters registered', () => {
      const consoleAdapter = pluginRegistry.getNotificationAdapter('webhook');
      expect(consoleAdapter).toBeDefined();
    });

    it('should list all notification adapters', () => {
      const adapters = pluginRegistry.listNotificationAdapters();
      expect(adapters.length).toBeGreaterThanOrEqual(1);
    });

    it('should register new notification adapter', () => {
      const mockAdapter: any = {
        name: 'test-notification',
        channel: 'test',
        send: async () => ({ success: true }),
        supports: (channel: string) => channel === 'test',
      };

      pluginRegistry.registerNotificationAdapter(mockAdapter);
      const adapter = pluginRegistry.getNotificationAdapter('test');
      expect(adapter).toBe(mockAdapter);
    });
  });

  describe('Metrics Adapters', () => {
    it('should have default metrics adapter', () => {
      const adapter = pluginRegistry.getMetricsAdapter();
      expect(adapter).toBeDefined();
      expect(adapter?.name).toBe('memory-metrics');
    });

    it('should allow switching active metrics adapter', () => {
      const mockAdapter: any = {
        name: 'test-metrics',
        recordCounter: () => {},
        recordGauge: () => {},
        recordHistogram: () => {},
        recordTiming: () => {},
        flush: async () => {},
      };

      pluginRegistry.registerMetricsAdapter(mockAdapter);
      const success = pluginRegistry.setActiveMetricsAdapter('test-metrics');
      expect(success).toBe(true);

      const adapter = pluginRegistry.getMetricsAdapter();
      expect(adapter).toBe(mockAdapter);
    });

    it('should return false when setting non-existent adapter', () => {
      const success = pluginRegistry.setActiveMetricsAdapter('non-existent');
      expect(success).toBe(false);
    });
  });
});
