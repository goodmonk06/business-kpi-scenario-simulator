/**
 * Simulation runner for computing KPI time series
 */

import { expressionEngine, ExpressionContext } from './expression-engine';

export interface KpiFormula {
  key: string;
  formula: string;
  description?: string;
}

export interface SimulationParameters {
  timeSteps: number; // Number of time periods to simulate (e.g., 12 months)
  initialValues: Record<string, number>; // Initial values for variables
  constants: Record<string, number>; // Constants used in formulas (growth rates, etc.)
  inputs?: Record<string, number[]>; // Pre-defined time series inputs (optional)
}

export interface SimulationResult {
  timestamps: string[]; // Array of time period labels
  kpis: Record<string, number[]>; // Time series for each KPI
  metadata: {
    startTime: Date;
    endTime: Date;
    timeSteps: number;
  };
}

export class SimulationRunner {
  /**
   * Run simulation with given KPI formulas and parameters
   */
  async run(formulas: KpiFormula[], parameters: SimulationParameters): Promise<SimulationResult> {
    const startTime = new Date();
    const { timeSteps, initialValues, constants, inputs = {} } = parameters;

    // Initialize result structure
    const kpis: Record<string, number[]> = {};
    const timestamps: string[] = [];

    // Initialize all KPI arrays
    for (const formula of formulas) {
      kpis[formula.key] = [];
    }

    // Sort formulas by dependency (simple topological sort)
    const sortedFormulas = this.sortFormulasByDependency(formulas);

    // Run simulation for each time step
    for (let t = 0; t < timeSteps; t++) {
      timestamps.push(`t${t}`);

      // Build context for this time step
      const context: ExpressionContext = {
        ...constants,
        t,
      };

      // Add initial values for t=0
      if (t === 0) {
        for (const [key, value] of Object.entries(initialValues)) {
          context[key] = value;
        }
      }

      // Add historical values from previous time steps
      for (const [key, values] of Object.entries(kpis)) {
        context[key] = values;
      }

      // Add pre-defined inputs
      for (const [key, values] of Object.entries(inputs)) {
        if (values[t] !== undefined) {
          context[key] = values[t];
        }
      }

      // Evaluate each formula in dependency order
      for (const formula of sortedFormulas) {
        try {
          const value = expressionEngine.evaluate(formula.formula, context);
          kpis[formula.key].push(value);

          // Update context with newly calculated value
          context[formula.key] = kpis[formula.key];
        } catch (error) {
          throw new Error(
            `Failed to evaluate KPI "${formula.key}" at time step ${t}: ${(error as Error).message}`
          );
        }
      }
    }

    const endTime = new Date();

    return {
      timestamps,
      kpis,
      metadata: {
        startTime,
        endTime,
        timeSteps,
      },
    };
  }

  /**
   * Simple topological sort of formulas based on dependencies
   * Ensures that dependent formulas are calculated after their dependencies
   */
  private sortFormulasByDependency(formulas: KpiFormula[]): KpiFormula[] {
    const sorted: KpiFormula[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    // Build dependency map
    const dependencies = new Map<string, Set<string>>();
    for (const formula of formulas) {
      const deps = new Set(expressionEngine.extractVariables(formula.formula));
      // Remove self-reference and non-KPI dependencies
      deps.delete(formula.key);
      dependencies.set(formula.key, deps);
    }

    // DFS-based topological sort
    const visit = (formula: KpiFormula) => {
      if (visited.has(formula.key)) return;

      if (visiting.has(formula.key)) {
        // Circular dependency detected - just add it anyway
        // (we'll handle it by evaluating in order and using previous values)
        return;
      }

      visiting.add(formula.key);

      const deps = dependencies.get(formula.key) || new Set();
      for (const dep of deps) {
        const depFormula = formulas.find((f) => f.key === dep);
        if (depFormula) {
          visit(depFormula);
        }
      }

      visiting.delete(formula.key);
      visited.add(formula.key);
      sorted.push(formula);
    };

    for (const formula of formulas) {
      visit(formula);
    }

    return sorted;
  }

  /**
   * Generate timestamps with custom formatting
   */
  generateTimestamps(count: number, startDate?: Date, interval: 'day' | 'week' | 'month' = 'month'): string[] {
    if (!startDate) {
      // Simple numeric timestamps
      return Array.from({ length: count }, (_, i) => `t${i}`);
    }

    // Generate actual dates
    const timestamps: string[] = [];
    const current = new Date(startDate);

    for (let i = 0; i < count; i++) {
      timestamps.push(current.toISOString().split('T')[0]);

      // Increment by interval
      switch (interval) {
        case 'day':
          current.setDate(current.getDate() + 1);
          break;
        case 'week':
          current.setDate(current.getDate() + 7);
          break;
        case 'month':
          current.setMonth(current.getMonth() + 1);
          break;
      }
    }

    return timestamps;
  }
}

// Export singleton instance
export const simulationRunner = new SimulationRunner();
