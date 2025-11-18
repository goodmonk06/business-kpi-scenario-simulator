/**
 * Domain Event System
 */

export interface DomainEvent<T = any> {
  type: string;
  timestamp: Date;
  data: T;
  metadata?: Record<string, any>;
}

// Event Types
export type ProjectCreatedEvent = DomainEvent<{
  projectId: string;
  name: string;
}>;

export type ProjectUpdatedEvent = DomainEvent<{
  projectId: string;
  changes: Record<string, any>;
}>;

export type ScenarioCreatedEvent = DomainEvent<{
  scenarioId: string;
  projectId: string;
  name: string;
}>;

export type SimulationStartedEvent = DomainEvent<{
  simulationId: string;
  scenarioId: string;
}>;

export type SimulationCompletedEvent = DomainEvent<{
  simulationId: string;
  scenarioId: string;
  duration: number;
  resultCount: number;
}>;

export type SimulationFailedEvent = DomainEvent<{
  simulationId: string;
  scenarioId: string;
  error: string;
}>;

export type ThresholdBreachedEvent = DomainEvent<{
  kpiKey: string;
  threshold: number;
  actualValue: number;
  scenarioId: string;
}>;

export type ExportRequestedEvent = DomainEvent<{
  exportId: string;
  format: string;
  scenarioId?: string;
}>;

export type ExportCompletedEvent = DomainEvent<{
  exportId: string;
  fileUrl: string;
  fileSize: number;
}>;

// Event Handler
export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => Promise<void> | void;

// Event Bus
class EventBus {
  private handlers = new Map<string, EventHandler[]>();

  on<T extends DomainEvent>(eventType: string, handler: EventHandler<T>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler as EventHandler);
  }

  off<T extends DomainEvent>(eventType: string, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler as EventHandler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  async emit<T extends DomainEvent>(event: T): Promise<void> {
    const handlers = this.handlers.get(event.type);
    if (!handlers || handlers.length === 0) {
      return;
    }

    // Execute handlers sequentially
    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (error) {
        console.error(`Error in event handler for ${event.type}:`, error);
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

// Export singleton
export const eventBus = new EventBus();

// Event factory functions
export function createEvent<T>(type: string, data: T, metadata?: Record<string, any>): DomainEvent<T> {
  return {
    type,
    timestamp: new Date(),
    data,
    metadata,
  };
}
