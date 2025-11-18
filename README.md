# Business KPI Scenario Simulator

A powerful business metrics simulator that allows you to define KPI models, run scenarios over time, and visualize results with AI-powered suggestions.

## Overview

This application enables business analysts and product managers to model complex business metrics using a flexible expression engine. Define KPIs with formulas, configure scenarios with different assumptions, run simulations to project metrics over time, and visualize the results with interactive charts.

**Key Capabilities:**
- **Expression Engine**: Define KPIs with formulas supporting arithmetic operations and time-series references
- **Scenario Modeling**: Configure parameters and run simulations to project business metrics
- **AI Suggestions**: Get LLM-powered KPI model suggestions based on business descriptions
- **Interactive Visualizations**: Real-time charts with toggleable metrics
- **Pre-built Templates**: SaaS, Marketplace, and E-commerce business model templates

## Tech Stack

### Backend
- **Fastify** - Fast and low overhead web framework
- **TypeScript** - Type-safe development
- **Prisma** - Modern database ORM
- **PostgreSQL** - Reliable relational database
- **OpenAI** - AI-powered scenario suggestions
- **Vitest** - Unit testing framework
- **Zod** - Schema validation

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety on the frontend
- **Tailwind CSS** - Utility-first styling
- **Recharts** - Beautiful data visualizations
- **SWR** - Data fetching and caching

### Infrastructure
- **Docker** - Containerization for all services
- **Docker Compose** - Multi-container orchestration

## Domain Model Summary

### Core Entities

```
Project
├── name: string
├── description: string
└── Relations:
    ├── KpiDefinitions[]
    └── Scenarios[]

KpiDefinition
├── key: string (e.g., "mrr", "users", "arpu")
├── formulaExpression: string (e.g., "users * arpu")
├── metaJson: object (description, displayName, units)
└── Relations:
    └── Project

Scenario
├── name: string
├── descriptionMarkdown: string
├── parametersJson: object (timeSteps, initialValues, constants)
└── Relations:
    ├── Project
    └── SimulationRuns[]

SimulationRun
├── startedAt: DateTime
├── finishedAt: DateTime
├── resultJson: object (timestamps, kpis, metadata)
└── Relations:
    └── Scenario
```

## Getting Started

### Prerequisites

- **Node.js** 18 or higher
- **Docker** and **Docker Compose**
- **OpenAI API Key** (optional, for AI suggestions)

### Quick Start (Docker - Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd business-kpi-scenario-simulator
   ```

2. **Set up environment variables**
   ```bash
   # Backend
   cp backend/.env.example backend/.env
   # Edit backend/.env and add your OpenAI API key (optional)

   # Frontend
   cp frontend/.env.example frontend/.env
   ```

3. **Start all services with Docker Compose**
   ```bash
   npm run docker:up
   ```

   This will start:
   - PostgreSQL database (port 5432)
   - Backend API (port 3001)
   - Frontend app (port 3000)

4. **Initialize the database** (first time only)
   ```bash
   # Wait for services to be ready, then:
   docker exec kpi-simulator-backend npx prisma db push
   docker exec kpi-simulator-backend npx prisma db seed
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - API Health: http://localhost:3001/health

6. **View logs**
   ```bash
   npm run docker:logs
   ```

7. **Stop services**
   ```bash
   npm run docker:down
   ```

### Local Development Setup

For active development with hot-reload:

1. **Start PostgreSQL only**
   ```bash
   npm run docker:dev
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

4. **Initialize database**
   ```bash
   npm run db:generate  # Generate Prisma Client
   npm run db:push      # Create database schema
   npm run db:seed      # Seed with demo data
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

   This starts both backend and frontend in watch mode:
   - Backend: http://localhost:3001 (with auto-reload)
   - Frontend: http://localhost:3000 (with hot-reload)

### Available Scripts

#### Root Level
```bash
npm run dev          # Start both backend and frontend in dev mode
npm run build        # Build both backend and frontend
npm run start        # Start both in production mode
npm test             # Run all tests
npm run lint         # Lint all code

# Database
npm run db:generate  # Generate Prisma Client
npm run db:push      # Push schema to database
npm run db:migrate   # Create and run migration
npm run db:seed      # Seed database with demo data
npm run db:reset     # Reset database and re-seed
npm run db:studio    # Open Prisma Studio

# Docker
npm run docker:dev   # Start PostgreSQL only (for local dev)
npm run docker:up    # Start all services (full stack)
npm run docker:down  # Stop all services
npm run docker:logs  # View logs

# Setup
npm run setup        # Complete setup: install + generate + push + seed
```

#### Backend Specific
```bash
cd backend
npm run dev          # Development mode with watch
npm run build        # Build TypeScript
npm run start        # Start production server
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
npm run lint         # Type check
```

#### Frontend Specific
```bash
cd frontend
npm run dev          # Development mode
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Lint code
```

## Example Flow (Vertical Slice)

### Complete End-to-End Demo: SaaS Subscription Model

This demonstrates the full workflow from project creation to visualization.

#### 1. **Create a Project**
Navigate to http://localhost:3000/projects and click "New Project"
- Name: "My SaaS Product"
- Description: "B2B subscription business"

#### 2. **Define KPIs**
On the project detail page, add KPI definitions:

| KPI Key | Formula | Description |
|---------|---------|-------------|
| `new_users` | `100` | New user acquisitions per month |
| `churned_users` | `users[t-1] * churn_rate` | Users who churned |
| `users` | `users[t-1] + new_users - churned_users` | Total active users |
| `mrr` | `users * arpu` | Monthly Recurring Revenue |
| `arr` | `mrr * 12` | Annual Recurring Revenue |
| `ltv` | `arpu * (1 / churn_rate)` | Lifetime Value |

#### 3. **Create a Scenario**
Click "New Scenario" and configure parameters:

```json
{
  "timeSteps": 24,
  "initialValues": {
    "users": 100
  },
  "constants": {
    "arpu": 50,
    "churn_rate": 0.05
  }
}
```

#### 4. **Run Simulation**
Click "Run Simulation" - the system will:
- Evaluate formulas in dependency order
- Calculate values for each time step
- Store results in the database

#### 5. **View Results**
The results page shows:
- **Interactive chart** with all KPIs plotted over time
- **Toggle buttons** to show/hide specific metrics
- **Summary statistics** table with initial, final, growth, and average values

**Expected Results (Month 24):**
- Users: ~1,900 (from 100 initial)
- MRR: ~$95,000
- ARR: ~$1.14M
- LTV: $1,000

### Or Use Pre-Seeded Data

After running `npm run db:seed`, you'll have three pre-configured projects:
1. **B2B SaaS Platform** - Subscription model
2. **Two-Sided Marketplace** - GMV and take rate
3. **D2C E-commerce Store** - Traffic and conversion

Simply navigate to http://localhost:3000/projects to explore them.

## Expression Engine

### Supported Operations

```javascript
// Simple arithmetic
mrr = users * arpu
arr = mrr * 12

// Time-series references
users[t] = users[t-1] + new_users - churned_users
churned_users = users[t-1] * churn_rate

// Complex expressions
ltv = arpu * (1 / churn_rate)
gross_profit = revenue - cogs
gmv = buyers * avg_transactions_per_buyer * avg_transaction_value
```

**Operators:** `+`, `-`, `*`, `/`, `^` (exponentiation)

**Variables:**
- Reference other KPIs by their key
- Use constants from scenario parameters
- Access time-series with `[t]`, `[t-1]`, `[t-2]`, etc.

### Formula Examples by Business Type

#### SaaS
```javascript
new_users = 100
churned_users = users[t-1] * churn_rate
users = users[t-1] + new_users - churned_users
mrr = users * arpu
arr = mrr * 12
ltv = arpu * (1 / churn_rate)
```

#### Marketplace
```javascript
buyers = buyers[t-1] * (1 + buyer_growth_rate)
sellers = sellers[t-1] * (1 + seller_growth_rate)
transactions = buyers * avg_transactions_per_buyer
gmv = transactions * avg_transaction_value
revenue = gmv * take_rate
```

#### E-commerce
```javascript
traffic = traffic[t-1] * (1 + traffic_growth_rate)
orders = traffic * conversion_rate
revenue = orders * avg_order_value
cogs = revenue * cogs_percentage
gross_profit = revenue - cogs
```

## Testing

### Run Tests

```bash
# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run specific test file
cd backend
npm test -- expression-engine.test.ts
```

### Test Coverage

The test suite includes:
- **Expression Engine Tests**: Formula evaluation, validation, variable extraction
- **Simulation Runner Tests**: SaaS, Marketplace, E-commerce scenarios
- **Dependency Resolution**: Topological sorting and circular dependency handling
- **Error Cases**: Invalid formulas, missing variables, edge cases

Current coverage: Core domain logic (expression engine, simulation runner)

## API Reference

### Base URL
```
http://localhost:3001
```

### Endpoints

#### Projects
```
GET    /projects           # List all projects
POST   /projects           # Create project
GET    /projects/:id       # Get project details
PATCH  /projects/:id       # Update project
DELETE /projects/:id       # Delete project
```

#### KPI Definitions
```
GET    /projects/:projectId/kpis  # List KPIs for project
POST   /kpis                       # Create KPI definition
PATCH  /kpis/:id                   # Update KPI
DELETE /kpis/:id                   # Delete KPI
POST   /kpis/validate              # Validate formula syntax
```

#### Scenarios
```
GET    /projects/:projectId/scenarios  # List scenarios
POST   /scenarios                       # Create scenario
GET    /scenarios/:id                   # Get scenario details
PATCH  /scenarios/:id                   # Update scenario
DELETE /scenarios/:id                   # Delete scenario
POST   /scenarios/:id/simulate          # Run simulation
POST   /scenarios/suggest               # Get AI suggestions
```

#### Simulations
```
GET    /simulations/:id                   # Get simulation run
GET    /scenarios/:scenarioId/simulations # List runs for scenario
DELETE /simulations/:id                   # Delete simulation run
```

### Example API Calls

```bash
# Health check
curl http://localhost:3001/health

# Create project
curl -X POST http://localhost:3001/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Project","description":"Testing"}'

# Validate formula
curl -X POST http://localhost:3001/kpis/validate \
  -H "Content-Type: application/json" \
  -d '{"formula":"users * arpu"}'

# Run simulation
curl -X POST http://localhost:3001/scenarios/{id}/simulate
```

## Environment Variables

### Backend (`backend/.env`)
```env
DATABASE_URL="postgresql://kpi_user:kpi_password@localhost:5432/kpi_simulator?schema=public"
OPENAI_API_KEY="sk-..."         # Optional: for AI suggestions
PORT=3001
NODE_ENV=development
LOG_LEVEL=info
CORS_ORIGIN=http://localhost:3000
```

### Frontend (`frontend/.env`)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Troubleshooting

### Database Connection Issues
```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# View PostgreSQL logs
docker logs kpi-simulator-db

# Reset database
npm run db:reset
```

### Port Already in Use
```bash
# Check what's using port 3000 or 3001
lsof -i :3000
lsof -i :3001

# Kill the process or change ports in .env files
```

### Docker Build Issues
```bash
# Clean rebuild
docker-compose down -v
docker-compose build --no-cache
docker-compose up
```

## Future Extensions

### Short Term
- [ ] Export simulation results to CSV/Excel
- [ ] Multi-scenario comparison view
- [ ] Custom date ranges and time intervals
- [ ] Formula autocomplete and syntax highlighting

### Medium Term
- [ ] Real-time collaboration on projects
- [ ] Template library for industry-specific models
- [ ] Monte Carlo simulation for uncertainty
- [ ] Sensitivity analysis tools
- [ ] Custom visualization themes

### Long Term
- [ ] API authentication and rate limiting
- [ ] Webhooks for simulation completion
- [ ] Integration with BI tools (Tableau, PowerBI)
- [ ] Version control for KPI models
- [ ] Scheduled simulation runs
- [ ] Multi-currency support

## Architecture Notes

### Expression Engine
The expression engine uses a safe evaluation approach:
1. Parses expressions to extract variables
2. Normalizes time-series references (`[t]`, `[t-1]`)
3. Validates syntax before evaluation
4. Uses Function constructor (not `eval`) for security
5. Restricts to mathematical operations only

### Simulation Runner
The simulation runner:
1. Sorts KPIs by dependency using topological sort
2. Evaluates formulas iteratively for each time step
3. Maintains historical values for time-series calculations
4. Handles circular dependencies gracefully
5. Provides clear error messages with context

### Error Handling
Centralized error handling with:
- Custom `AppError` classes for different error types
- Zod validation error transformation
- Prisma error mapping
- Consistent API response format
- Detailed logging in development

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm test`)
5. Run linting (`npm run lint`)
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## License

MIT License - see LICENSE file for details

---

Built with ❤️ using Fastify, Next.js, and TypeScript
