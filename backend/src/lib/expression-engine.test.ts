import { describe, it, expect } from 'vitest';
import { ExpressionEngine } from './expression-engine';

describe('ExpressionEngine', () => {
  const engine = new ExpressionEngine();

  describe('evaluate', () => {
    it('should evaluate simple arithmetic', () => {
      expect(engine.evaluate('2 + 3', {})).toBe(5);
      expect(engine.evaluate('10 - 4', {})).toBe(6);
      expect(engine.evaluate('3 * 4', {})).toBe(12);
      expect(engine.evaluate('20 / 5', {})).toBe(4);
      expect(engine.evaluate('2 ^ 3', {})).toBe(8);
    });

    it('should evaluate with variables', () => {
      const context = { users: 100, arpu: 50 };
      expect(engine.evaluate('users * arpu', context)).toBe(5000);
    });

    it('should evaluate complex expressions', () => {
      const context = { a: 10, b: 5, c: 2 };
      expect(engine.evaluate('(a + b) * c', context)).toBe(30);
      expect(engine.evaluate('a * (b + c)', context)).toBe(70);
    });

    it('should handle time-series references', () => {
      const context = {
        users: [90, 95, 100],
        growth_rate: 0.1,
      };

      // users[t-1] should get the second-to-last value (95)
      expect(engine.evaluate('users[t-1] * (1 + growth_rate)', context)).toBe(104.5);
    });

    it('should handle current time reference', () => {
      const context = {
        users: [90, 95, 100],
      };

      // users[t] should get the last value (100)
      expect(engine.evaluate('users[t]', context)).toBe(100);
    });

    it('should handle multiple time-series operations', () => {
      const context = {
        users: [80, 90, 100],
        new_users: 15,
        churned_users: 5,
      };

      // users[t-1] + new_users - churned_users = 100 + 15 - 5 = 110
      expect(engine.evaluate('users[t-1] + new_users - churned_users', context)).toBe(110);
    });

    it('should throw error for unsafe expressions', () => {
      expect(() => engine.evaluate('console.log("hack")', {})).toThrow();
      expect(() => engine.evaluate('process.exit()', {})).toThrow();
    });
  });

  describe('validate', () => {
    it('should validate correct expressions', () => {
      expect(engine.validate('users * arpu').valid).toBe(true);
      expect(engine.validate('users[t-1] + new_users').valid).toBe(true);
      expect(engine.validate('(a + b) * c / d').valid).toBe(true);
    });

    it('should reject invalid expressions', () => {
      const result = engine.validate('users *');
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('extractVariables', () => {
    it('should extract simple variables', () => {
      const vars = engine.extractVariables('users * arpu');
      expect(vars).toContain('users');
      expect(vars).toContain('arpu');
      expect(vars.length).toBe(2);
    });

    it('should extract time-series variables', () => {
      const vars = engine.extractVariables('users[t-1] + new_users - churned_users');
      expect(vars).toContain('users');
      expect(vars).toContain('new_users');
      expect(vars).toContain('churned_users');
    });

    it('should not duplicate variables', () => {
      const vars = engine.extractVariables('users[t-1] + users[t-2]');
      expect(vars.filter(v => v === 'users').length).toBe(1);
    });
  });

  describe('SaaS metrics calculations', () => {
    it('should calculate MRR correctly', () => {
      const context = { users: 100, arpu: 50 };
      const mrr = engine.evaluate('users * arpu', context);
      expect(mrr).toBe(5000);
    });

    it('should calculate ARR correctly', () => {
      const context = { mrr: 5000 };
      const arr = engine.evaluate('mrr * 12', context);
      expect(arr).toBe(60000);
    });

    it('should calculate LTV correctly', () => {
      const context = { arpu: 50, churn_rate: 0.05 };
      const ltv = engine.evaluate('arpu * (1 / churn_rate)', context);
      expect(ltv).toBe(1000);
    });

    it('should calculate user churn correctly', () => {
      const context = {
        users: [100],
        churn_rate: 0.05,
      };
      const churned = engine.evaluate('users[t-1] * churn_rate', context);
      expect(churned).toBe(5);
    });

    it('should calculate net user growth', () => {
      const context = {
        users: [100],
        new_users: 20,
        churned_users: 5,
      };
      const newTotal = engine.evaluate('users[t-1] + new_users - churned_users', context);
      expect(newTotal).toBe(115);
    });
  });

  describe('Marketplace metrics calculations', () => {
    it('should calculate GMV correctly', () => {
      const context = {
        transactions: 1000,
        avg_transaction_value: 100,
      };
      const gmv = engine.evaluate('transactions * avg_transaction_value', context);
      expect(gmv).toBe(100000);
    });

    it('should calculate platform revenue with take rate', () => {
      const context = {
        gmv: 100000,
        take_rate: 0.15,
      };
      const revenue = engine.evaluate('gmv * take_rate', context);
      expect(revenue).toBe(15000);
    });

    it('should calculate buyer growth', () => {
      const context = {
        buyers: [1000],
        buyer_growth_rate: 0.15,
      };
      const newBuyers = engine.evaluate('buyers[t-1] * (1 + buyer_growth_rate)', context);
      expect(newBuyers).toBe(1150);
    });
  });

  describe('E-commerce metrics calculations', () => {
    it('should calculate orders from traffic and conversion', () => {
      const context = {
        traffic: 10000,
        conversion_rate: 0.03,
      };
      const orders = engine.evaluate('traffic * conversion_rate', context);
      expect(orders).toBe(300);
    });

    it('should calculate revenue from orders', () => {
      const context = {
        orders: 300,
        avg_order_value: 75,
      };
      const revenue = engine.evaluate('orders * avg_order_value', context);
      expect(revenue).toBe(22500);
    });

    it('should calculate gross profit', () => {
      const context = {
        revenue: 22500,
        cogs: 9000,
      };
      const profit = engine.evaluate('revenue - cogs', context);
      expect(profit).toBe(13500);
    });

    it('should calculate COGS percentage', () => {
      const context = {
        revenue: 22500,
        cogs_percentage: 0.40,
      };
      const cogs = engine.evaluate('revenue * cogs_percentage', context);
      expect(cogs).toBe(9000);
    });
  });
});
