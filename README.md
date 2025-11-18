# Business KPI Scenario Simulator

A powerful business metrics simulator that allows you to define KPI models, run scenarios over time, and visualize results with AI-powered suggestions.

## Features

- **📊 Flexible Expression Engine**: Define custom KPI formulas with time-series support
- **🎯 Scenario Simulation**: Model different business scenarios with varying parameters
- **📈 Interactive Visualizations**: Real-time charts showing KPI evolution over time
- **🤖 AI-Powered Suggestions**: Get LLM-generated KPI models based on business descriptions
- **⚡ Fast & Scalable**: Built with Fastify and Next.js for optimal performance
- **🗄️ PostgreSQL Backend**: Reliable data persistence with Prisma ORM

## Tech Stack

### Backend
- **Fastify** - Fast and low overhead web framework
- **TypeScript** - Type-safe development
- **Prisma** - Modern database ORM
- **PostgreSQL** - Reliable relational database
- **OpenAI** - AI-powered scenario suggestions

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety on the frontend
- **Tailwind CSS** - Utility-first styling
- **Recharts** - Beautiful data visualizations
- **SWR** - Data fetching and caching

## Quick Start

### Prerequisites

- Node.js 18+
- Docker and Docker Compose (for PostgreSQL)
- OpenAI API key (optional, for AI suggestions)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/business-kpi-scenario-simulator.git
   cd business-kpi-scenario-simulator
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start PostgreSQL**
   ```bash
   npm run docker:up
   ```

4. **Set up backend environment**
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env and add your OpenAI API key (optional)
   ```

5. **Initialize database**
   ```bash
   cd backend
   npm run db:push
   npm run db:generate
   ```

6. **Set up frontend environment**
   ```bash
   cd frontend
   cp .env.example .env
   ```

7. **Start development servers**
   ```bash
   # From root directory
   npm run dev
   ```

   This will start:
   - Backend API at http://localhost:3001
   - Frontend at http://localhost:3000

## Architecture

### Expression Engine

The expression engine supports mathematical formulas with variables and time-series references:

```javascript
// Simple arithmetic
mrr = users * arpu

// Time-series references
users[t] = users[t-1] + new_users - churned_users

// Complex formulas
ltv = arpu * (1 / churn_rate)
churned_users = users[t-1] * churn_rate
```

**Supported Operations:**
- Arithmetic: `+`, `-`, `*`, `/`, `^` (exponentiation)
- Parentheses for grouping
- Variable references
- Time-series notation: `var[t]`, `var[t-1]`, `var[t-2]`, etc.

### Simulation Runner

The simulation runner:
1. Sorts KPIs by dependency (topological sort)
2. Evaluates formulas for each time step
3. Maintains historical values for time-series calculations
4. Handles circular dependencies gracefully

### Data Model

```
Project
  ├── KpiDefinition (key, formula, metadata)
  └── Scenario (parameters, description)
       └── SimulationRun (results, timestamps)
```

## Examples

### Example 1: SaaS Subscription Business

**Business Description:**
"B2B SaaS product with monthly subscription, targeting 10% monthly growth and 5% churn rate, $50 ARPU"

**KPI Definitions:**

| Key | Formula | Description |
|-----|---------|-------------|
| `new_users` | `100` | New user acquisitions per month |
| `churned_users` | `users[t-1] * churn_rate` | Users who churned |
| `users` | `users[t-1] + new_users - churned_users` | Total active users |
| `mrr` | `users * arpu` | Monthly Recurring Revenue |
| `arr` | `mrr * 12` | Annual Recurring Revenue |
| `ltv` | `arpu * (1 / churn_rate)` | Lifetime Value |

**Scenario Parameters:**
```json
{
  "timeSteps": 24,
  "initialValues": {
    "users": 100
  },
  "constants": {
    "arpu": 50,
    "churn_rate": 0.05,
    "new_users": 100
  }
}
```

**Expected Results (Month 24):**
- Users: ~1,900
- MRR: ~$95,000
- ARR: ~$1.14M
- LTV: $1,000

### Example 2: Marketplace Platform

**Business Description:**
"Two-sided marketplace connecting buyers and sellers, 15% take rate on all transactions"

**KPI Definitions:**

| Key | Formula | Description |
|-----|---------|-------------|
| `buyers` | `buyers[t-1] * (1 + buyer_growth_rate)` | Active buyers |
| `sellers` | `sellers[t-1] * (1 + seller_growth_rate)` | Active sellers |
| `transactions` | `buyers * avg_transactions_per_buyer` | Total transactions |
| `gmv` | `transactions * avg_transaction_value` | Gross Merchandise Value |
| `revenue` | `gmv * take_rate` | Platform revenue |

**Scenario Parameters:**
```json
{
  "timeSteps": 12,
  "initialValues": {
    "buyers": 1000,
    "sellers": 100
  },
  "constants": {
    "buyer_growth_rate": 0.15,
    "seller_growth_rate": 0.10,
    "avg_transactions_per_buyer": 2,
    "avg_transaction_value": 100,
    "take_rate": 0.15
  }
}
```

**Expected Results (Month 12):**
- Buyers: ~5,350
- Sellers: ~314
- GMV: ~$1.07M
- Revenue: ~$160K

### Example 3: E-commerce Store

**Business Description:**
"Direct-to-consumer e-commerce with 3% conversion rate and 20% monthly traffic growth"

**KPI Definitions:**

| Key | Formula | Description |
|-----|---------|-------------|
| `traffic` | `traffic[t-1] * (1 + traffic_growth_rate)` | Website visitors |
| `orders` | `traffic * conversion_rate` | Number of orders |
| `revenue` | `orders * avg_order_value` | Total revenue |
| `cogs` | `revenue * cogs_percentage` | Cost of Goods Sold |
| `gross_profit` | `revenue - cogs` | Gross profit |
| `profit_margin` | `gross_profit / revenue` | Gross margin % |

**Scenario Parameters:**
```json
{
  "timeSteps": 12,
  "initialValues": {
    "traffic": 10000
  },
  "constants": {
    "traffic_growth_rate": 0.20,
    "conversion_rate": 0.03,
    "avg_order_value": 75,
    "cogs_percentage": 0.40
  }
}
```

## API Reference

### Projects

```
GET    /projects          List all projects
POST   /projects          Create project
GET    /projects/:id      Get project details
PATCH  /projects/:id      Update project
DELETE /projects/:id      Delete project
```

### KPI Definitions

```
GET    /projects/:projectId/kpis    List KPIs for project
POST   /kpis                         Create KPI definition
PATCH  /kpis/:id                     Update KPI
DELETE /kpis/:id                     Delete KPI
POST   /kpis/validate                Validate formula
```

### Scenarios

```
GET    /projects/:projectId/scenarios    List scenarios
POST   /scenarios                         Create scenario
GET    /scenarios/:id                     Get scenario details
PATCH  /scenarios/:id                     Update scenario
DELETE /scenarios/:id                     Delete scenario
POST   /scenarios/:id/simulate            Run simulation
POST   /scenarios/suggest                 Get AI suggestions
```

### Simulations

```
GET    /simulations/:id                    Get simulation run
GET    /scenarios/:scenarioId/simulations  List runs for scenario
DELETE /simulations/:id                    Delete simulation run
```

## AI-Powered Suggestions

The system can generate KPI models using OpenAI's GPT-4. Simply provide a business description:

```typescript
POST /scenarios/suggest
{
  "description": "B2B SaaS with 5% monthly growth and 2% churn, $100 ARPU"
}
```

Response includes:
- Suggested KPI definitions with formulas
- Initial parameter values
- Time series configuration
- Business model description

## Development

### Project Structure

```
business-kpi-scenario-simulator/
├── backend/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── expression-engine.ts    # Formula evaluator
│   │   │   ├── simulation-runner.ts    # Time-series simulator
│   │   │   └── db.ts                   # Prisma client
│   │   ├── routes/                     # API endpoints
│   │   ├── services/
│   │   │   └── llm-helper.ts           # OpenAI integration
│   │   └── index.ts                    # Server entry
│   ├── prisma/
│   │   └── schema.prisma               # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/                        # Next.js pages
│   │   ├── components/                 # React components
│   │   ├── lib/
│   │   │   └── api.ts                  # API client
│   │   └── types/                      # TypeScript types
│   └── package.json
├── docker-compose.yml                  # PostgreSQL setup
└── package.json                        # Root workspace
```

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Database Management

```bash
# Generate Prisma client
npm run db:generate

# Push schema changes
npm run db:push

# Create migration
npm run db:migrate

# Open Prisma Studio
npm run db:studio
```

### Building for Production

```bash
# Build all packages
npm run build

# Start production servers
cd backend && npm start
cd frontend && npm start
```

## Environment Variables

### Backend (.env)

```env
DATABASE_URL="postgresql://kpi_user:kpi_password@localhost:5432/kpi_simulator?schema=public"
OPENAI_API_KEY="sk-..."
PORT=3001
NODE_ENV=development
LOG_LEVEL=info
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env)

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- GitHub Issues: https://github.com/yourusername/business-kpi-scenario-simulator/issues
- Documentation: https://github.com/yourusername/business-kpi-scenario-simulator/wiki

## Roadmap

- [ ] Export simulation results to CSV/Excel
- [ ] Multi-scenario comparison view
- [ ] Real-time collaboration
- [ ] Template library for common business models
- [ ] Monte Carlo simulation for uncertainty
- [ ] Sensitivity analysis tools
- [ ] Custom visualization themes
- [ ] API rate limiting and authentication
- [ ] Webhooks for simulation completion
- [ ] Integration with BI tools (Tableau, PowerBI)

---

Built with ❤️ using Fastify, Next.js, and TypeScript
