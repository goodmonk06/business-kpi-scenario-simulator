/**
 * JSON Export Adapter Implementation
 */

import { IExportAdapter, ExportData, ExportResult } from './index';

export class JSONExportAdapter implements IExportAdapter {
  name = 'json-export';
  format = 'json' as const;

  supports(format: string): boolean {
    return format === 'json';
  }

  async export(data: ExportData): Promise<ExportResult> {
    const json = JSON.stringify(data, null, 2);
    const buffer = Buffer.from(json, 'utf-8');

    return {
      data: buffer,
      mimeType: 'application/json',
      filename: `simulation-export-${Date.now()}.json`,
      size: buffer.length,
    };
  }
}
