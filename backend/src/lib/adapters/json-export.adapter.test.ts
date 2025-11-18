import { describe, it, expect } from 'vitest';
import { JSONExportAdapter } from './json-export.adapter';

describe('JSONExportAdapter', () => {
  const adapter = new JSONExportAdapter();

  describe('supports', () => {
    it('should support json format', () => {
      expect(adapter.supports('json')).toBe(true);
    });

    it('should not support other formats', () => {
      expect(adapter.supports('csv')).toBe(false);
      expect(adapter.supports('excel')).toBe(false);
    });
  });

  describe('export', () => {
    it('should export data to JSON', async () => {
      const data = {
        timestamps: ['t0', 't1', 't2'],
        kpis: {
          users: [100, 110, 121],
          mrr: [5000, 5500, 6050],
        },
        metadata: {
          projectName: 'Test Project',
          scenarioName: 'Test Scenario',
        },
      };

      const result = await adapter.export(data);

      expect(result.mimeType).toBe('application/json');
      expect(result.filename).toMatch(/\.json$/);
      expect(result.size).toBeGreaterThan(0);

      const json = JSON.parse(result.data.toString('utf-8'));
      expect(json).toEqual(data);
    });

    it('should handle nested objects', async () => {
      const data = {
        timestamps: ['t0'],
        kpis: { users: [100] },
        metadata: {
          nested: {
            level: {
              deep: 'value',
            },
          },
        },
      };

      const result = await adapter.export(data);
      const json = JSON.parse(result.data.toString('utf-8'));

      expect(json.metadata.nested.level.deep).toBe('value');
    });

    it('should handle arrays in metadata', async () => {
      const data = {
        timestamps: ['t0'],
        kpis: { users: [100] },
        metadata: {
          tags: ['tag1', 'tag2', 'tag3'],
        },
      };

      const result = await adapter.export(data);
      const json = JSON.parse(result.data.toString('utf-8'));

      expect(json.metadata.tags).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('should produce formatted JSON', async () => {
      const data = {
        timestamps: ['t0'],
        kpis: { users: [100] },
      };

      const result = await adapter.export(data);
      const jsonString = result.data.toString('utf-8');

      // Check for formatting (indentation)
      expect(jsonString).toContain('\n');
      expect(jsonString).toContain('  '); // 2-space indent
    });
  });
});
