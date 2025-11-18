import { describe, it, expect } from 'vitest';
import { CSVExportAdapter } from './csv-export.adapter';

describe('CSVExportAdapter', () => {
  const adapter = new CSVExportAdapter();

  describe('supports', () => {
    it('should support csv format', () => {
      expect(adapter.supports('csv')).toBe(true);
    });

    it('should not support other formats', () => {
      expect(adapter.supports('json')).toBe(false);
      expect(adapter.supports('excel')).toBe(false);
    });
  });

  describe('export', () => {
    it('should export basic data to CSV', async () => {
      const data = {
        timestamps: ['t0', 't1', 't2'],
        kpis: {
          users: [100, 110, 121],
          mrr: [5000, 5500, 6050],
        },
      };

      const result = await adapter.export(data);

      expect(result.mimeType).toBe('text/csv');
      expect(result.filename).toMatch(/\.csv$/);
      expect(result.size).toBeGreaterThan(0);

      const csv = result.data.toString('utf-8');
      expect(csv).toContain('timestamp,users,mrr');
      expect(csv).toContain('t0,100,5000');
      expect(csv).toContain('t1,110,5500');
      expect(csv).toContain('t2,121,6050');
    });

    it('should filter by KPI keys', async () => {
      const data = {
        timestamps: ['t0', 't1'],
        kpis: {
          users: [100, 110],
          mrr: [5000, 5500],
          arr: [60000, 66000],
        },
        filters: {
          kpiKeys: ['users', 'mrr'],
        },
      };

      const result = await adapter.export(data);
      const csv = result.data.toString('utf-8');

      expect(csv).toContain('users');
      expect(csv).toContain('mrr');
      expect(csv).not.toContain('arr');
    });

    it('should filter by time range', async () => {
      const data = {
        timestamps: ['t0', 't1', 't2', 't3', 't4'],
        kpis: {
          users: [100, 110, 121, 133, 146],
        },
        filters: {
          startIndex: 1,
          endIndex: 4,
        },
      };

      const result = await adapter.export(data);
      const csv = result.data.toString('utf-8');
      const lines = csv.trim().split('\n');

      // Header + 3 data rows
      expect(lines.length).toBe(4);
      expect(lines[1]).toContain('t1');
      expect(lines[2]).toContain('t2');
      expect(lines[3]).toContain('t3');
    });

    it('should handle empty KPIs', async () => {
      const data = {
        timestamps: ['t0'],
        kpis: {},
      };

      const result = await adapter.export(data);
      const csv = result.data.toString('utf-8');

      expect(csv).toBe('timestamp\nt0');
    });

    it('should format numbers correctly', async () => {
      const data = {
        timestamps: ['t0'],
        kpis: {
          decimal: [1.234567],
          large: [1234567.89],
          negative: [-123.45],
        },
      };

      const result = await adapter.export(data);
      const csv = result.data.toString('utf-8');

      expect(csv).toContain('1.234567');
      expect(csv).toContain('1234567.89');
      expect(csv).toContain('-123.45');
    });
  });
});
