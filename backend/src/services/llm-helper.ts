/**
 * LLM Helper service using OpenAI to suggest KPI models and formulas
 */

import OpenAI from 'openai';

export interface KpiSuggestion {
  key: string;
  formula: string;
  description: string;
  displayName: string;
}

export interface ScenarioSuggestion {
  kpis: KpiSuggestion[];
  parameters: {
    timeSteps: number;
    initialValues: Record<string, number>;
    constants: Record<string, number>;
  };
  description: string;
}

export class LLMHelper {
  private openai: OpenAI | null = null;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  /**
   * Suggest KPI model based on business description
   */
  async suggestKpiModel(description: string): Promise<ScenarioSuggestion> {
    if (!this.openai) {
      // Return default suggestion if no API key
      return this.getDefaultSuggestion(description);
    }

    try {
      const prompt = this.buildPrompt(description);

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are a business metrics expert. Given a business description, suggest relevant KPIs and their formulas.

Return a JSON object with this structure:
{
  "kpis": [
    {
      "key": "string (lowercase, underscore-separated)",
      "formula": "string (mathematical expression)",
      "description": "string",
      "displayName": "string"
    }
  ],
  "parameters": {
    "timeSteps": number (suggested simulation length in months),
    "initialValues": { "key": number },
    "constants": { "key": number }
  },
  "description": "string (summary of the model)"
}

Formula syntax:
- Use arithmetic operators: +, -, *, /, ^
- Reference other KPIs by their key
- Use time-series notation: users[t-1] for previous period
- Common KPIs: users, mrr, arpu, churn_rate, new_users, churned_users, cac, ltv

Example formulas:
- mrr = users * arpu
- users[t] = users[t-1] + new_users - churned_users
- churned_users = users[t-1] * churn_rate
- ltv = arpu * (1 / churn_rate)`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      const suggestion = JSON.parse(content) as ScenarioSuggestion;
      return this.validateAndNormalizeSuggestion(suggestion);
    } catch (error) {
      console.error('LLM suggestion failed:', error);
      // Fall back to default suggestion
      return this.getDefaultSuggestion(description);
    }
  }

  /**
   * Build prompt from business description
   */
  private buildPrompt(description: string): string {
    return `Please suggest a KPI model for the following business:

${description}

Include relevant metrics and their formulas.`;
  }

  /**
   * Validate and normalize LLM suggestion
   */
  private validateAndNormalizeSuggestion(suggestion: ScenarioSuggestion): ScenarioSuggestion {
    // Ensure all required fields are present
    if (!suggestion.kpis || !Array.isArray(suggestion.kpis)) {
      throw new Error('Invalid suggestion: missing kpis array');
    }

    if (!suggestion.parameters) {
      suggestion.parameters = {
        timeSteps: 12,
        initialValues: {},
        constants: {},
      };
    }

    // Validate each KPI
    for (const kpi of suggestion.kpis) {
      if (!kpi.key || !kpi.formula) {
        throw new Error(`Invalid KPI: missing key or formula`);
      }

      // Normalize key to lowercase with underscores
      kpi.key = kpi.key.toLowerCase().replace(/\s+/g, '_');

      if (!kpi.displayName) {
        kpi.displayName = kpi.key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      }

      if (!kpi.description) {
        kpi.description = kpi.displayName;
      }
    }

    return suggestion;
  }

  /**
   * Get default suggestion when LLM is unavailable
   */
  private getDefaultSuggestion(description: string): ScenarioSuggestion {
    const lowerDesc = description.toLowerCase();

    // Detect business type and return appropriate template
    if (lowerDesc.includes('saas') || lowerDesc.includes('subscription')) {
      return this.getSaasSuggestion();
    } else if (lowerDesc.includes('marketplace')) {
      return this.getMarketplaceSuggestion();
    } else if (lowerDesc.includes('ecommerce') || lowerDesc.includes('e-commerce')) {
      return this.getEcommerceSuggestion();
    }

    // Default to SaaS model
    return this.getSaasSuggestion();
  }

  /**
   * SaaS business model template
   */
  private getSaasSuggestion(): ScenarioSuggestion {
    return {
      kpis: [
        {
          key: 'new_users',
          formula: '100',
          description: 'New user acquisitions per period',
          displayName: 'New Users',
        },
        {
          key: 'churned_users',
          formula: 'users[t-1] * churn_rate',
          description: 'Users who churned in this period',
          displayName: 'Churned Users',
        },
        {
          key: 'users',
          formula: 'users[t-1] + new_users - churned_users',
          description: 'Total active users',
          displayName: 'Active Users',
        },
        {
          key: 'mrr',
          formula: 'users * arpu',
          description: 'Monthly Recurring Revenue',
          displayName: 'MRR',
        },
        {
          key: 'arr',
          formula: 'mrr * 12',
          description: 'Annual Recurring Revenue',
          displayName: 'ARR',
        },
        {
          key: 'ltv',
          formula: 'arpu * (1 / churn_rate)',
          description: 'Customer Lifetime Value',
          displayName: 'LTV',
        },
      ],
      parameters: {
        timeSteps: 24,
        initialValues: {
          users: 100,
        },
        constants: {
          arpu: 50,
          churn_rate: 0.05,
          growth_rate: 0.1,
        },
      },
      description: 'SaaS subscription business model with user growth, churn, and revenue metrics',
    };
  }

  /**
   * Marketplace business model template
   */
  private getMarketplaceSuggestion(): ScenarioSuggestion {
    return {
      kpis: [
        {
          key: 'buyers',
          formula: 'buyers[t-1] * (1 + buyer_growth_rate)',
          description: 'Total active buyers',
          displayName: 'Active Buyers',
        },
        {
          key: 'sellers',
          formula: 'sellers[t-1] * (1 + seller_growth_rate)',
          description: 'Total active sellers',
          displayName: 'Active Sellers',
        },
        {
          key: 'transactions',
          formula: 'buyers * avg_transactions_per_buyer',
          description: 'Total transactions per period',
          displayName: 'Transactions',
        },
        {
          key: 'gmv',
          formula: 'transactions * avg_transaction_value',
          description: 'Gross Merchandise Value',
          displayName: 'GMV',
        },
        {
          key: 'revenue',
          formula: 'gmv * take_rate',
          description: 'Platform revenue from take rate',
          displayName: 'Revenue',
        },
      ],
      parameters: {
        timeSteps: 12,
        initialValues: {
          buyers: 1000,
          sellers: 100,
        },
        constants: {
          buyer_growth_rate: 0.15,
          seller_growth_rate: 0.1,
          avg_transactions_per_buyer: 2,
          avg_transaction_value: 100,
          take_rate: 0.15,
        },
      },
      description: 'Marketplace platform model with buyers, sellers, GMV, and take rate revenue',
    };
  }

  /**
   * E-commerce business model template
   */
  private getEcommerceSuggestion(): ScenarioSuggestion {
    return {
      kpis: [
        {
          key: 'traffic',
          formula: 'traffic[t-1] * (1 + traffic_growth_rate)',
          description: 'Website visitors',
          displayName: 'Traffic',
        },
        {
          key: 'orders',
          formula: 'traffic * conversion_rate',
          description: 'Number of orders',
          displayName: 'Orders',
        },
        {
          key: 'revenue',
          formula: 'orders * avg_order_value',
          description: 'Total revenue',
          displayName: 'Revenue',
        },
        {
          key: 'cogs',
          formula: 'revenue * cogs_percentage',
          description: 'Cost of Goods Sold',
          displayName: 'COGS',
        },
        {
          key: 'gross_profit',
          formula: 'revenue - cogs',
          description: 'Gross profit after COGS',
          displayName: 'Gross Profit',
        },
      ],
      parameters: {
        timeSteps: 12,
        initialValues: {
          traffic: 10000,
        },
        constants: {
          traffic_growth_rate: 0.2,
          conversion_rate: 0.03,
          avg_order_value: 75,
          cogs_percentage: 0.4,
        },
      },
      description: 'E-commerce business model with traffic, conversion, revenue, and profitability metrics',
    };
  }
}

// Export singleton instance
export const llmHelper = new LLMHelper();
