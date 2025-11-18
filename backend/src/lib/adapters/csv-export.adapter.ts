/**
 * CSV Export Adapter Implementation
 */

import { IExportAdapter, ExportData, ExportResult, ExportFilters } from './index';

export class CSVExportAdapter implements IExportAdapter {
  name = 'csv-export';
  format = 'csv' as const;

  supports(format: string): boolean {
    return format === 'csv';
  }

  async export(data: ExportData): Promise<ExportResult> {
    const { timestamps, kpis, filters } = data;

    // Apply filters
    const filteredData = this.applyFilters(data, filters);

    // Build CSV
    const csv = this.buildCSV(filteredData);
    const buffer = Buffer.from(csv, 'utf-8');

    return {
      data: buffer,
      mimeType: 'text/csv',
      filename: `simulation-export-${Date.now()}.csv`,
      size: buffer.length,
    };
  }

  private applyFilters(data: ExportData, filters?: ExportFilters): ExportData {
    if (!filters) return data;

    let timestamps = data.timestamps;
    let kpis = data.kpis;

    // Filter by KPI keys
    if (filters.kpiKeys && filters.kpiKeys.length > 0) {
      kpis = Object.fromEntries(
        Object.entries(kpis).filter(([key]) => filters.kpiKeys!.includes(key))
      );
    }

    // Filter by time range
    if (filters.startIndex !== undefined || filters.endIndex !== undefined) {
      const start = filters.startIndex || 0;
      const end = filters.endIndex || timestamps.length;

      timestamps = timestamps.slice(start, end);
      kpis = Object.fromEntries(
        Object.entries(kpis).map(([key, values]) => [key, values.slice(start, end)])
      );
    }

    return { ...data, timestamps, kpis };
  }

  private buildCSV(data: ExportData): string {
    const { timestamps, kpis } = data;
    const kpiKeys = Object.keys(kpis);

    // Header row
    const header = ['timestamp', ...kpiKeys].join(',');

    // Data rows
    const rows = timestamps.map((timestamp, i) => {
      const values = kpiKeys.map((key) => kpis[key][i]);
      return [timestamp, ...values].join(',');
    });

    return [header, ...rows].join('\n');
  }
}
