/**
 * Adapter interfaces for pluggable functionality
 */

// Export Format Adapter
export interface IExportAdapter {
  name: string;
  format: 'csv' | 'excel' | 'json' | 'pdf';
  export(data: ExportData): Promise<ExportResult>;
  supports(format: string): boolean;
}

export interface ExportData {
  timestamps: string[];
  kpis: Record<string, number[]>;
  metadata?: Record<string, any>;
  filters?: ExportFilters;
}

export interface ExportFilters {
  kpiKeys?: string[];
  startIndex?: number;
  endIndex?: number;
}

export interface ExportResult {
  data: Buffer | string;
  mimeType: string;
  filename: string;
  size: number;
}

// Notification Adapter
export interface INotificationAdapter {
  name: string;
  channel: 'email' | 'slack' | 'webhook' | 'sms';
  send(notification: Notification): Promise<NotificationResult>;
  supports(channel: string): boolean;
}

export interface Notification {
  type: 'simulation_complete' | 'threshold_breached' | 'export_ready' | 'error';
  title: string;
  message: string;
  data?: Record<string, any>;
  recipients?: string[];
  priority?: 'low' | 'normal' | 'high' | 'urgent';
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

// Metrics Adapter
export interface IMetricsAdapter {
  name: string;
  recordCounter(name: string, value: number, labels?: Record<string, string>): void;
  recordGauge(name: string, value: number, labels?: Record<string, string>): void;
  recordHistogram(name: string, value: number, labels?: Record<string, string>): void;
  recordTiming(name: string, durationMs: number, labels?: Record<string, string>): void;
  flush(): Promise<void>;
}

// Storage Adapter
export interface IStorageAdapter {
  name: string;
  store(key: string, data: Buffer, metadata?: Record<string, any>): Promise<string>;
  retrieve(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<boolean>;
  exists(key: string): Promise<boolean>;
  getUrl(key: string): string;
}

// AI Provider Adapter
export interface IAIAdapter {
  name: string;
  provider: 'openai' | 'anthropic' | 'local' | 'custom';
  generateSuggestion(prompt: AISuggestionPrompt): Promise<AISuggestionResult>;
  supports(capability: string): boolean;
}

export interface AISuggestionPrompt {
  type: 'kpi_model' | 'scenario_params' | 'formula_validation' | 'insights';
  input: string;
  context?: Record<string, any>;
  options?: {
    temperature?: number;
    maxTokens?: number;
  };
}

export interface AISuggestionResult {
  success: boolean;
  data?: any;
  error?: string;
  tokens?: number;
}
