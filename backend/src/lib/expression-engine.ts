/**
 * Simple expression engine for evaluating KPI formulas
 * Supports: arithmetic operations, variables, time-series references
 *
 * Examples:
 *   "users * arpu"
 *   "users[t-1] * (1 + growthRate) - churnedUsers"
 *   "newUsers - churnedUsers"
 */

export interface ExpressionContext {
  [key: string]: number | number[];
}

export class ExpressionEngine {
  /**
   * Evaluate an expression with given context
   */
  evaluate(expression: string, context: ExpressionContext): number {
    try {
      const normalizedExpr = this.normalizeExpression(expression, context);
      return this.safeEval(normalizedExpr);
    } catch (error) {
      throw new Error(`Failed to evaluate expression "${expression}": ${(error as Error).message}`);
    }
  }

  /**
   * Normalize expression by replacing variables with their values
   */
  private normalizeExpression(expression: string, context: ExpressionContext): string {
    let normalized = expression;

    // Replace time-series references like "users[t-1]" or "users[t]"
    const timeSeriesPattern = /(\w+)\[t\s*-\s*(\d+)\]/g;
    normalized = normalized.replace(timeSeriesPattern, (match, varName, offset) => {
      const offsetNum = parseInt(offset, 10);
      const value = this.getTimeSeriesValue(varName, offsetNum, context);
      return value.toString();
    });

    // Replace current time references like "users[t]"
    const currentTimePattern = /(\w+)\[t\]/g;
    normalized = normalized.replace(currentTimePattern, (match, varName) => {
      const value = this.getTimeSeriesValue(varName, 0, context);
      return value.toString();
    });

    // Replace simple variable references
    const variablePattern = /\b([a-zA-Z_]\w*)\b/g;
    normalized = normalized.replace(variablePattern, (match, varName) => {
      // Skip if it's a function name (followed by parenthesis)
      if (normalized.indexOf(`${varName}(`) !== -1) {
        return match;
      }

      if (varName in context) {
        const value = context[varName];
        if (typeof value === 'number') {
          return value.toString();
        }
        // If it's an array, use the last value (current time)
        if (Array.isArray(value) && value.length > 0) {
          return value[value.length - 1].toString();
        }
      }

      // If variable not found, keep as is (might be a math function)
      return match;
    });

    return normalized;
  }

  /**
   * Get value from time series with offset
   */
  private getTimeSeriesValue(varName: string, offset: number, context: ExpressionContext): number {
    const value = context[varName];

    if (typeof value === 'number') {
      // If it's a scalar, just return it (no time dimension)
      return value;
    }

    if (Array.isArray(value)) {
      const index = value.length - 1 - offset;
      if (index >= 0 && index < value.length) {
        return value[index];
      }
      // If offset is out of bounds, return 0 or first value
      return offset > 0 ? (value[0] || 0) : 0;
    }

    throw new Error(`Variable "${varName}" not found in context`);
  }

  /**
   * Safely evaluate mathematical expression
   * Only allows mathematical operations, no code execution
   */
  private safeEval(expression: string): number {
    // Remove whitespace
    const cleaned = expression.trim();

    // Validate expression contains only safe characters
    if (!/^[0-9+\-*/(). \t^]+$/.test(cleaned)) {
      throw new Error(`Expression contains unsafe characters: ${cleaned}`);
    }

    // Replace ^ with ** for exponentiation
    const jsExpr = cleaned.replace(/\^/g, '**');

    try {
      // Use Function constructor instead of eval for slightly better safety
      const result = new Function(`return ${jsExpr}`)();

      if (typeof result !== 'number' || !isFinite(result)) {
        throw new Error(`Expression did not evaluate to a valid number: ${result}`);
      }

      return result;
    } catch (error) {
      throw new Error(`Invalid mathematical expression: ${jsExpr}`);
    }
  }

  /**
   * Validate if an expression is syntactically correct
   */
  validate(expression: string): { valid: boolean; error?: string } {
    try {
      // Try to parse the expression structure
      const testContext: ExpressionContext = {};

      // Extract all variables from expression
      const variables = this.extractVariables(expression);

      // Create test context with dummy values
      for (const variable of variables) {
        testContext[variable] = 1;
      }

      this.evaluate(expression, testContext);
      return { valid: true };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  /**
   * Extract variable names from expression
   */
  extractVariables(expression: string): string[] {
    const variables = new Set<string>();

    // Match time-series references
    const timeSeriesPattern = /(\w+)\[t(?:\s*-\s*\d+)?\]/g;
    let match;
    while ((match = timeSeriesPattern.exec(expression)) !== null) {
      variables.add(match[1]);
    }

    // Match simple variable names
    const variablePattern = /\b([a-zA-Z_]\w*)\b/g;
    while ((match = variablePattern.exec(expression)) !== null) {
      const varName = match[1];
      // Skip if it looks like a time-series reference or function
      if (!expression.includes(`${varName}[`) && !expression.includes(`${varName}(`)) {
        variables.add(varName);
      }
    }

    return Array.from(variables);
  }
}

// Export singleton instance
export const expressionEngine = new ExpressionEngine();
