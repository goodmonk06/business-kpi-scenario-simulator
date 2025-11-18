import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clean existing data
  console.log('Cleaning existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.export.deleteMany();
  await prisma.dashboard.deleteMany();
  await prisma.simulationComparison.deleteMany();
  await prisma.simulationRun.deleteMany();
  await prisma.scenario.deleteMany();
  await prisma.kpiDefinition.deleteMany();
  await prisma.project.deleteMany();
  await prisma.kpiCategory.deleteMany();
  await prisma.projectTemplate.deleteMany();
  await prisma.scenarioTemplate.deleteMany();
  await prisma.tag.deleteMany();

  // Create SaaS project
  console.log('Creating SaaS project...');
  const saasProject = await prisma.project.create({
    data: {
      name: 'B2B SaaS Platform',
      description: 'Subscription-based SaaS with monthly billing',
    },
  });

  // Create KPI definitions for SaaS
  console.log('Creating KPI definitions for SaaS...');
  await prisma.kpiDefinition.createMany({
    data: [
      {
        projectId: saasProject.id,
        key: 'new_users',
        formulaExpression: '100',
        metaJson: {
          description: 'New user acquisitions per month',
          displayName: 'New Users',
          units: 'users',
        },
      },
      {
        projectId: saasProject.id,
        key: 'churned_users',
        formulaExpression: 'users[t-1] * churn_rate',
        metaJson: {
          description: 'Users who churned in this period',
          displayName: 'Churned Users',
          units: 'users',
        },
      },
      {
        projectId: saasProject.id,
        key: 'users',
        formulaExpression: 'users[t-1] + new_users - churned_users',
        metaJson: {
          description: 'Total active users',
          displayName: 'Active Users',
          units: 'users',
        },
      },
      {
        projectId: saasProject.id,
        key: 'mrr',
        formulaExpression: 'users * arpu',
        metaJson: {
          description: 'Monthly Recurring Revenue',
          displayName: 'MRR',
          units: 'USD',
        },
      },
      {
        projectId: saasProject.id,
        key: 'arr',
        formulaExpression: 'mrr * 12',
        metaJson: {
          description: 'Annual Recurring Revenue',
          displayName: 'ARR',
          units: 'USD',
        },
      },
      {
        projectId: saasProject.id,
        key: 'ltv',
        formulaExpression: 'arpu * (1 / churn_rate)',
        metaJson: {
          description: 'Customer Lifetime Value',
          displayName: 'LTV',
          units: 'USD',
        },
      },
    ],
  });

  // Create scenario for SaaS
  console.log('Creating SaaS scenario...');
  await prisma.scenario.create({
    data: {
      projectId: saasProject.id,
      name: 'Growth Scenario - 10% Monthly Growth',
      descriptionMarkdown: `
## Growth Strategy

This scenario models a healthy SaaS business with:
- 10% monthly user growth
- 5% monthly churn rate
- $50 average revenue per user (ARPU)
- Starting with 100 users

Expected results after 24 months:
- ~1,900 active users
- ~$95,000 MRR
- ~$1.14M ARR
      `,
      parametersJson: {
        timeSteps: 24,
        initialValues: {
          users: 100,
        },
        constants: {
          arpu: 50,
          churn_rate: 0.05,
        },
      },
    },
  });

  // Create Marketplace project
  console.log('Creating Marketplace project...');
  const marketplaceProject = await prisma.project.create({
    data: {
      name: 'Two-Sided Marketplace',
      description: 'Platform connecting buyers and sellers with transaction fees',
    },
  });

  // Create KPI definitions for Marketplace
  console.log('Creating KPI definitions for Marketplace...');
  await prisma.kpiDefinition.createMany({
    data: [
      {
        projectId: marketplaceProject.id,
        key: 'buyers',
        formulaExpression: 'buyers[t-1] * (1 + buyer_growth_rate)',
        metaJson: {
          description: 'Total active buyers on the platform',
          displayName: 'Active Buyers',
          units: 'users',
        },
      },
      {
        projectId: marketplaceProject.id,
        key: 'sellers',
        formulaExpression: 'sellers[t-1] * (1 + seller_growth_rate)',
        metaJson: {
          description: 'Total active sellers on the platform',
          displayName: 'Active Sellers',
          units: 'users',
        },
      },
      {
        projectId: marketplaceProject.id,
        key: 'transactions',
        formulaExpression: 'buyers * avg_transactions_per_buyer',
        metaJson: {
          description: 'Total transactions per period',
          displayName: 'Transactions',
          units: 'transactions',
        },
      },
      {
        projectId: marketplaceProject.id,
        key: 'gmv',
        formulaExpression: 'transactions * avg_transaction_value',
        metaJson: {
          description: 'Gross Merchandise Value',
          displayName: 'GMV',
          units: 'USD',
        },
      },
      {
        projectId: marketplaceProject.id,
        key: 'revenue',
        formulaExpression: 'gmv * take_rate',
        metaJson: {
          description: 'Platform revenue from take rate',
          displayName: 'Revenue',
          units: 'USD',
        },
      },
    ],
  });

  // Create scenario for Marketplace
  console.log('Creating Marketplace scenario...');
  await prisma.scenario.create({
    data: {
      projectId: marketplaceProject.id,
      name: 'Marketplace Growth - 15% Buyer Growth',
      descriptionMarkdown: `
## Marketplace Expansion

This scenario models a growing marketplace with:
- 15% monthly buyer growth
- 10% monthly seller growth
- 15% take rate on transactions
- Average transaction value of $100

Starting with 1,000 buyers and 100 sellers.
      `,
      parametersJson: {
        timeSteps: 12,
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
      },
    },
  });

  // Create E-commerce project
  console.log('Creating E-commerce project...');
  const ecommerceProject = await prisma.project.create({
    data: {
      name: 'D2C E-commerce Store',
      description: 'Direct-to-consumer online retail business',
    },
  });

  // Create KPI definitions for E-commerce
  console.log('Creating KPI definitions for E-commerce...');
  await prisma.kpiDefinition.createMany({
    data: [
      {
        projectId: ecommerceProject.id,
        key: 'traffic',
        formulaExpression: 'traffic[t-1] * (1 + traffic_growth_rate)',
        metaJson: {
          description: 'Monthly website visitors',
          displayName: 'Traffic',
          units: 'visitors',
        },
      },
      {
        projectId: ecommerceProject.id,
        key: 'orders',
        formulaExpression: 'traffic * conversion_rate',
        metaJson: {
          description: 'Number of orders placed',
          displayName: 'Orders',
          units: 'orders',
        },
      },
      {
        projectId: ecommerceProject.id,
        key: 'revenue',
        formulaExpression: 'orders * avg_order_value',
        metaJson: {
          description: 'Total revenue from sales',
          displayName: 'Revenue',
          units: 'USD',
        },
      },
      {
        projectId: ecommerceProject.id,
        key: 'cogs',
        formulaExpression: 'revenue * cogs_percentage',
        metaJson: {
          description: 'Cost of Goods Sold',
          displayName: 'COGS',
          units: 'USD',
        },
      },
      {
        projectId: ecommerceProject.id,
        key: 'gross_profit',
        formulaExpression: 'revenue - cogs',
        metaJson: {
          description: 'Gross profit after COGS',
          displayName: 'Gross Profit',
          units: 'USD',
        },
      },
    ],
  });

  // Create scenario for E-commerce
  console.log('Creating E-commerce scenario...');
  await prisma.scenario.create({
    data: {
      projectId: ecommerceProject.id,
      name: 'Traffic Growth - 20% Monthly',
      descriptionMarkdown: `
## E-commerce Growth

This scenario models an e-commerce store with:
- 20% monthly traffic growth
- 3% conversion rate
- $75 average order value
- 40% COGS

Starting with 10,000 monthly visitors.
      `,
      parametersJson: {
        timeSteps: 12,
        initialValues: {
          traffic: 10000,
        },
        constants: {
          traffic_growth_rate: 0.20,
          conversion_rate: 0.03,
          avg_order_value: 75,
          cogs_percentage: 0.40,
        },
      },
    },
  });

  // Create KPI Categories
  console.log('Creating KPI categories...');
  const revenueCategory = await prisma.kpiCategory.create({
    data: {
      name: 'Revenue',
      description: 'Revenue-related metrics',
      color: '#10B981',
      icon: 'currency-dollar',
      sortOrder: 1,
    },
  });

  const growthCategory = await prisma.kpiCategory.create({
    data: {
      name: 'Growth',
      description: 'User and customer growth metrics',
      color: '#3B82F6',
      icon: 'trending-up',
      sortOrder: 2,
    },
  });

  const engagementCategory = await prisma.kpiCategory.create({
    data: {
      name: 'Engagement',
      description: 'User engagement and retention metrics',
      color: '#8B5CF6',
      icon: 'users',
      sortOrder: 3,
    },
  });

  // Create Project Templates
  console.log('Creating project templates...');
  await prisma.projectTemplate.createMany({
    data: [
      {
        name: 'SaaS Subscription Model',
        description: 'Complete KPI model for subscription-based SaaS businesses with MRR, ARR, churn, and LTV metrics',
        category: 'SAAS',
        tags: ['saas', 'subscription', 'mrr', 'churn'],
        kpiDefinitionsJson: [
          { key: 'new_users', formulaExpression: '100', metaJson: { description: 'New user acquisitions per month', displayName: 'New Users', units: 'users' } },
          { key: 'churned_users', formulaExpression: 'users[t-1] * churn_rate', metaJson: { description: 'Users who churned', displayName: 'Churned Users', units: 'users' } },
          { key: 'users', formulaExpression: 'users[t-1] + new_users - churned_users', metaJson: { description: 'Total active users', displayName: 'Active Users', units: 'users' } },
          { key: 'mrr', formulaExpression: 'users * arpu', metaJson: { description: 'Monthly Recurring Revenue', displayName: 'MRR', units: 'USD' } },
          { key: 'arr', formulaExpression: 'mrr * 12', metaJson: { description: 'Annual Recurring Revenue', displayName: 'ARR', units: 'USD' } },
          { key: 'ltv', formulaExpression: 'arpu * (1 / churn_rate)', metaJson: { description: 'Customer Lifetime Value', displayName: 'LTV', units: 'USD' } },
        ],
        scenarioTemplatesJson: [
          {
            name: 'Conservative Growth',
            descriptionMarkdown: '5% monthly growth with 3% churn',
            parametersJson: { timeSteps: 24, initialValues: { users: 100 }, constants: { arpu: 50, churn_rate: 0.03 } },
          },
        ],
        metaJson: { icon: '💼', color: '#3B82F6', popularityScore: 95 },
        isPublic: true,
      },
      {
        name: 'Marketplace Platform',
        description: 'Two-sided marketplace model with GMV, take rate, and network effects',
        category: 'MARKETPLACE',
        tags: ['marketplace', 'gmv', 'platform', 'network-effects'],
        kpiDefinitionsJson: [
          { key: 'buyers', formulaExpression: 'buyers[t-1] * (1 + buyer_growth_rate)', metaJson: { description: 'Active buyers', displayName: 'Buyers', units: 'users' } },
          { key: 'sellers', formulaExpression: 'sellers[t-1] * (1 + seller_growth_rate)', metaJson: { description: 'Active sellers', displayName: 'Sellers', units: 'users' } },
          { key: 'transactions', formulaExpression: 'buyers * avg_transactions_per_buyer', metaJson: { description: 'Total transactions', displayName: 'Transactions', units: 'count' } },
          { key: 'gmv', formulaExpression: 'transactions * avg_transaction_value', metaJson: { description: 'Gross Merchandise Value', displayName: 'GMV', units: 'USD' } },
          { key: 'revenue', formulaExpression: 'gmv * take_rate', metaJson: { description: 'Platform revenue', displayName: 'Revenue', units: 'USD' } },
        ],
        scenarioTemplatesJson: [],
        metaJson: { icon: '🏪', color: '#10B981', popularityScore: 85 },
        isPublic: true,
      },
      {
        name: 'E-commerce Funnel',
        description: 'E-commerce conversion funnel with traffic, conversion, and profitability metrics',
        category: 'ECOMMERCE',
        tags: ['ecommerce', 'conversion', 'funnel', 'retail'],
        kpiDefinitionsJson: [
          { key: 'traffic', formulaExpression: 'traffic[t-1] * (1 + traffic_growth_rate)', metaJson: { description: 'Website visitors', displayName: 'Traffic', units: 'visitors' } },
          { key: 'orders', formulaExpression: 'traffic * conversion_rate', metaJson: { description: 'Orders placed', displayName: 'Orders', units: 'orders' } },
          { key: 'revenue', formulaExpression: 'orders * avg_order_value', metaJson: { description: 'Total revenue', displayName: 'Revenue', units: 'USD' } },
          { key: 'cogs', formulaExpression: 'revenue * cogs_percentage', metaJson: { description: 'Cost of Goods Sold', displayName: 'COGS', units: 'USD' } },
          { key: 'gross_profit', formulaExpression: 'revenue - cogs', metaJson: { description: 'Gross profit', displayName: 'Gross Profit', units: 'USD' } },
        ],
        scenarioTemplatesJson: [],
        metaJson: { icon: '🛒', color: '#F59E0B', popularityScore: 80 },
        isPublic: true,
      },
      {
        name: 'FinTech Payment Volume',
        description: 'Payment processing volume, transaction fees, and compliance metrics',
        category: 'FINTECH',
        tags: ['fintech', 'payments', 'transactions', 'fees'],
        kpiDefinitionsJson: [
          { key: 'users', formulaExpression: 'users[t-1] * (1 + user_growth_rate)', metaJson: { description: 'Active users', displayName: 'Users', units: 'users' } },
          { key: 'transactions', formulaExpression: 'users * avg_transactions_per_user', metaJson: { description: 'Total transactions', displayName: 'Transactions', units: 'count' } },
          { key: 'volume', formulaExpression: 'transactions * avg_transaction_amount', metaJson: { description: 'Payment volume', displayName: 'Volume', units: 'USD' } },
          { key: 'revenue', formulaExpression: 'volume * fee_percentage', metaJson: { description: 'Fee revenue', displayName: 'Revenue', units: 'USD' } },
        ],
        scenarioTemplatesJson: [],
        metaJson: { icon: '💳', color: '#8B5CF6', popularityScore: 70 },
        isPublic: true,
      },
    ],
  });

  // Create Tags
  console.log('Creating tags...');
  await prisma.tag.createMany({
    data: [
      { name: 'saas', color: '#3B82F6', usageCount: 5 },
      { name: 'marketplace', color: '#10B981', usageCount: 3 },
      { name: 'ecommerce', color: '#F59E0B', usageCount: 3 },
      { name: 'fintech', color: '#8B5CF6', usageCount: 2 },
      { name: 'growth', color: '#EC4899', usageCount: 8 },
      { name: 'revenue', color: '#14B8A6', usageCount: 10 },
      { name: 'demo', color: '#6366F1', usageCount: 12 },
    ],
  });

  console.log('✅ Seed completed successfully!');
  console.log(`
📊 Phase 3 Seed Data Created:
  - ${3} Projects (SaaS, Marketplace, E-commerce)
  - ${16} KPI Definitions
  - ${3} Scenarios
  - ${3} KPI Categories (Revenue, Growth, Engagement)
  - ${4} Project Templates (SaaS, Marketplace, E-commerce, FinTech)
  - ${7} Tags

🚀 You can now:
  1. Visit http://localhost:3000/projects to see the projects
  2. Explore /templates/projects to browse project templates
  3. Try instantiating a template as a new project
  4. Click on scenarios to run simulations and see charts
  5. Create comparisons between multiple scenarios
  6. Export simulation results in CSV or JSON format
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
