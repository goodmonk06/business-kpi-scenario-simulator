# Changelog

All notable changes to the Business KPI Scenario Simulator will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - Phase 3: Deep Expansion - 2024

### Added

#### Domain Model Expansion
- **ProjectTemplate** - Reusable project blueprints with pre-configured KPIs and scenarios
- **ScenarioTemplate** - Template scenarios for common business models
- **KpiCategory** - Organize KPIs into logical groups (Revenue, Growth, Engagement)
- **SimulationComparison** - Compare multiple scenarios side-by-side
- **Export** - Export management with status tracking and multiple formats
- **Dashboard** - Custom dashboard configurations with widget support
- **AuditLog** - Complete audit trail of all changes
- **Tag** - Flexible tagging system for projects and scenarios
- Added enums: `ProjectStatus`, `TemplateCategory`, `ExportFormat`, `ExportStatus`

#### Extension Points & Plugin System
- `IExportAdapter` interface for pluggable export formats
- `INotificationAdapter` interface for notification channels
- `IMetricsAdapter` interface for metrics collection
- `IStorageAdapter` interface for storage backends
- `IAIAdapter` interface for swappable AI providers
- Plugin Registry for managing all adapters
- CSV export adapter implementation
- JSON export adapter implementation
- Console notification adapter
- Memory metrics adapter

#### Event System
- Typed domain events: `ProjectCreated`, `SimulationCompleted`, `ThresholdBreached`, etc.
- Event bus with subscription model
- Event handlers with automatic error handling
- Foundation for async event processing

#### Logging & Metrics
- Structured logging system with log levels (DEBUG, INFO, WARN, ERROR)
- Contextual logging with child loggers
- Metrics recording: counters, gauges, histograms, timings
- Performance timer helpers
- Automatic metrics flush on graceful shutdown

#### New API Endpoints

**Template Management:**
- `GET /templates/projects` - List all project templates
- `GET /templates/projects/:id` - Get template details
- `POST /templates/projects` - Create new template
- `POST /templates/projects/instantiate` - Create project from template
- `GET /templates/projects/by-category` - Filter templates by category

**Scenario Comparison:**
- `POST /comparisons` - Create scenario comparison
- `GET /comparisons/:id` - Get comparison with full scenario data
- `GET /comparisons` - List all comparisons
- `DELETE /comparisons/:id` - Delete comparison

**Export Management:**
- `POST /exports` - Create export job
- `GET /exports/:id` - Get export status
- `GET /exports` - List all exports
- `GET /exports/:id/download` - Download exported file

**Metrics:**
- `GET /metrics` - Metrics endpoint (Prometheus format ready)

#### Seed Data Enhancements
- 3 KPI Categories with icons and colors
- 4 Project Templates:
  * SaaS Subscription Model
  * Marketplace Platform
  * E-commerce Funnel
  * FinTech Payment Volume
- 7 Tags for organization
- Usage statistics tracking on templates

### Changed

#### Enhanced Existing Models
- **Project**: Added `status`, `tags`, `metaJson` fields
- **Scenario**: Added `tags`, `isFavorite` fields
- **SimulationRun**: Added `error` field for failure tracking
- **KpiDefinition**: Added `categoryId` for categorization

#### Architecture Improvements
- Centralized error handling with custom error classes
- Event-driven architecture foundation
- Plugin-based adapter system
- Graceful shutdown with cleanup
- Structured logging throughout application

#### API Improvements
- Consistent error response format
- Better error messages with context
- Performance metrics on all operations
- Audit logging on mutations

### Deprecated
- None

### Removed
- None

### Fixed
- None

### Security
- Added input validation on all new endpoints
- Zod schema validation for all request bodies

## [1.0.0] - Phase 2: Production Ready - 2024

### Added
- Complete KPI scenario simulation engine
- Expression evaluator with time-series support
- REST API with CRUD operations
- Next.js frontend with interactive charts
- Docker Compose setup
- Comprehensive test suite (50+ tests)
- Seed data with 3 business model examples
- Centralized error handling
- CI/CD with GitHub Actions

### Features
- Formula-based KPI definitions
- Scenario configuration and simulation
- Time-series projections
- Interactive visualizations
- AI-powered scenario suggestions (OpenAI)
- Export to CSV and JSON

## [0.1.0] - Initial Release

### Added
- Basic project structure
- Database schema with Prisma
- Fastify backend
- Next.js frontend
- Docker setup for PostgreSQL
