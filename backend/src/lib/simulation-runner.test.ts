import { describe, it, expect } from 'vitest';
import { SimulationRunner } from './simulation-runner';

describe('SimulationRunner', () => {
  const runner = new SimulationRunner();

  describe('run - SaaS scenario', () => {
    it('should simulate user growth with churn', async () => {
      const formulas = [
        { key: 'new_users', formula: '10' },
        { key: 'churned_users', formula: 'users[t-1] * 0.05' },
        { key: 'users', formula: 'users[t-1] + new_users - churned_users' },
      ];

      const parameters = {
        timeSteps: 5,
        initialValues: { users: 100 },
        constants: {},
      };

      const result = await runner.run(formulas, parameters);

      expect(result.timestamps).toHaveLength(5);
      expect(result.kpis.users).toHaveLength(5);
      expect(result.kpis.new_users).toHaveLength(5);
      expect(result.kpis.churned_users).toHaveLength(5);

      // First time step: users = 100 + 10 - 5 = 105
      expect(result.kpis.users[0]).toBe(105);

      // All new_users should be 10
      expect(result.kpis.new_users.every(v => v === 10)).toBe(true);

      // Users should grow over time
      expect(result.kpis.users[4]).toBeGreaterThan(result.kpis.users[0]);
    });

    it('should calculate MRR and ARR correctly', async () => {
      const formulas = [
        { key: 'users', formula: '100' },
        { key: 'mrr', formula: 'users * arpu' },
        { key: 'arr', formula: 'mrr * 12' },
      ];

      const parameters = {
        timeSteps: 3,
        initialValues: {},
        constants: { arpu: 50 },
      };

      const result = await runner.run(formulas, parameters);

      expect(result.kpis.mrr[0]).toBe(5000); // 100 * 50
      expect(result.kpis.arr[0]).toBe(60000); // 5000 * 12
    });

    it('should calculate LTV correctly', async () => {
      const formulas = [
        { key: 'ltv', formula: 'arpu * (1 / churn_rate)' },
      ];

      const parameters = {
        timeSteps: 1,
        initialValues: {},
        constants: { arpu: 50, churn_rate: 0.05 },
      };

      const result = await runner.run(formulas, parameters);

      expect(result.kpis.ltv[0]).toBe(1000); // 50 / 0.05
    });
  });

  describe('run - Marketplace scenario', () => {
    it('should simulate marketplace growth', async () => {
      const formulas = [
        { key: 'buyers', formula: 'buyers[t-1] * (1 + buyer_growth_rate)' },
        { key: 'sellers', formula: 'sellers[t-1] * (1 + seller_growth_rate)' },
        { key: 'transactions', formula: 'buyers * avg_transactions_per_buyer' },
        { key: 'gmv', formula: 'transactions * avg_transaction_value' },
        { key: 'revenue', formula: 'gmv * take_rate' },
      ];

      const parameters = {
        timeSteps: 3,
        initialValues: {
          buyers: 1000,
          sellers: 100,
        },
        constants: {
          buyer_growth_rate: 0.15,
          seller_growth_rate: 0.10,
          avg_transactions_per_buyer: 2,
          avg_transaction_value: 100,
          take_rate: 0.15,
        },
      };

      const result = await runner.run(formulas, parameters);

      // Buyers should grow by 15% each period
      expect(result.kpis.buyers[0]).toBe(1150); // 1000 * 1.15
      expect(result.kpis.buyers[1]).toBe(1322.5); // 1150 * 1.15

      // Sellers should grow by 10% each period
      expect(result.kpis.sellers[0]).toBe(110); // 100 * 1.10

      // GMV should increase as buyers grow
      expect(result.kpis.gmv[0]).toBe(230000); // 1150 * 2 * 100

      // Revenue should be 15% of GMV
      expect(result.kpis.revenue[0]).toBe(34500); // 230000 * 0.15
    });
  });

  describe('run - E-commerce scenario', () => {
    it('should simulate e-commerce metrics', async () => {
      const formulas = [
        { key: 'traffic', formula: 'traffic[t-1] * (1 + traffic_growth_rate)' },
        { key: 'orders', formula: 'traffic * conversion_rate' },
        { key: 'revenue', formula: 'orders * avg_order_value' },
        { key: 'cogs', formula: 'revenue * cogs_percentage' },
        { key: 'gross_profit', formula: 'revenue - cogs' },
      ];

      const parameters = {
        timeSteps: 3,
        initialValues: {
          traffic: 10000,
        },
        constants: {
          traffic_growth_rate: 0.20,
          conversion_rate: 0.03,
          avg_order_value: 75,
          cogs_percentage: 0.40,
        },
      };

      const result = await runner.run(formulas, parameters);

      // Traffic should grow by 20%
      expect(result.kpis.traffic[0]).toBe(12000); // 10000 * 1.20

      // Orders at 3% conversion
      expect(result.kpis.orders[0]).toBe(360); // 12000 * 0.03

      // Revenue
      expect(result.kpis.revenue[0]).toBe(27000); // 360 * 75

      // COGS at 40%
      expect(result.kpis.cogs[0]).toBe(10800); // 27000 * 0.40

      // Gross profit
      expect(result.kpis.gross_profit[0]).toBe(16200); // 27000 - 10800
    });
  });

  describe('dependency sorting', () => {
    it('should handle dependent formulas in correct order', async () => {
      const formulas = [
        { key: 'c', formula: 'a + b' },
        { key: 'b', formula: 'a * 2' },
        { key: 'a', formula: '10' },
      ];

      const parameters = {
        timeSteps: 1,
        initialValues: {},
        constants: {},
      };

      const result = await runner.run(formulas, parameters);

      expect(result.kpis.a[0]).toBe(10);
      expect(result.kpis.b[0]).toBe(20);
      expect(result.kpis.c[0]).toBe(30);
    });

    it('should handle circular dependencies gracefully', async () => {
      const formulas = [
        { key: 'a', formula: 'b + 1' },
        { key: 'b', formula: 'a + 1' },
      ];

      const parameters = {
        timeSteps: 1,
        initialValues: { a: 5, b: 5 },
        constants: {},
      };

      // Should not throw, even with circular dependency
      const result = await runner.run(formulas, parameters);
      expect(result.kpis.a).toBeDefined();
      expect(result.kpis.b).toBeDefined();
    });
  });

  describe('generateTimestamps', () => {
    it('should generate simple numeric timestamps', () => {
      const timestamps = runner.generateTimestamps(5);
      expect(timestamps).toEqual(['t0', 't1', 't2', 't3', 't4']);
    });

    it('should generate date-based timestamps', () => {
      const startDate = new Date('2024-01-01');
      const timestamps = runner.generateTimestamps(3, startDate, 'month');

      expect(timestamps).toHaveLength(3);
      expect(timestamps[0]).toBe('2024-01-01');
      expect(timestamps[1]).toBe('2024-02-01');
      expect(timestamps[2]).toBe('2024-03-01');
    });
  });

  describe('error handling', () => {
    it('should throw error for invalid formula', async () => {
      const formulas = [
        { key: 'invalid', formula: 'users *' },
      ];

      const parameters = {
        timeSteps: 1,
        initialValues: {},
        constants: {},
      };

      await expect(runner.run(formulas, parameters)).rejects.toThrow();
    });

    it('should provide clear error message with KPI name', async () => {
      const formulas = [
        { key: 'users', formula: '100' },
        { key: 'mrr', formula: 'users * arpu' }, // arpu not defined
      ];

      const parameters = {
        timeSteps: 1,
        initialValues: {},
        constants: {},
      };

      await expect(runner.run(formulas, parameters)).rejects.toThrow(/mrr/);
    });
  });
});
