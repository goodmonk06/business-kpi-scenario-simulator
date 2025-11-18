/**
 * TypeScript type definitions
 */

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    kpiDefinitions: number;
    scenarios: number;
  };
  kpiDefinitions?: KpiDefinition[];
  scenarios?: Scenario[];
}

export interface KpiDefinition {
  id: string;
  projectId: string;
  key: string;
  formulaExpression: string;
  metaJson?: {
    description?: string;
    displayName?: string;
    units?: string;
    color?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Scenario {
  id: string;
  projectId: string;
  name: string;
  descriptionMarkdown?: string;
  parametersJson: SimulationParameters;
  createdAt: string;
  updatedAt: string;
  _count?: {
    simulationRuns: number;
  };
  project?: Project;
  simulationRuns?: SimulationRun[];
}

export interface SimulationParameters {
  timeSteps: number;
  initialValues: Record<string, number>;
  constants: Record<string, number>;
  inputs?: Record<string, number[]>;
}

export interface SimulationRun {
  id: string;
  scenarioId: string;
  startedAt: string;
  finishedAt?: string;
  resultJson?: SimulationResult;
  createdAt: string;
  scenario?: Scenario;
}

export interface SimulationResult {
  timestamps: string[];
  kpis: Record<string, number[]>;
  metadata: {
    startTime: string;
    endTime: string;
    timeSteps: number;
  };
}

export interface KpiSuggestion {
  key: string;
  formula: string;
  description: string;
  displayName: string;
}

export interface ScenarioSuggestion {
  kpis: KpiSuggestion[];
  parameters: SimulationParameters;
  description: string;
}
