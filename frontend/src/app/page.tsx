import Link from 'next/link';

export default function Home() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
          Business KPI Scenario Simulator
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
          Model, simulate, and visualize your business metrics over time
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="card">
          <h2 className="text-2xl font-semibold mb-3">📈 Define KPIs</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Create custom KPI models with formulas like MRR, ARPU, churn rate, and more.
          </p>
        </div>

        <div className="card">
          <h2 className="text-2xl font-semibold mb-3">🎯 Run Scenarios</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Simulate different business scenarios with varying growth rates, pricing, and assumptions.
          </p>
        </div>

        <div className="card">
          <h2 className="text-2xl font-semibold mb-3">🤖 AI-Powered</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Get AI suggestions for KPI models based on your business description.
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link href="/projects" className="btn btn-primary text-lg px-8 py-3">
          Get Started
        </Link>
      </div>

      <div className="card mt-8">
        <h2 className="text-2xl font-semibold mb-4">Example Use Cases</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-semibold text-lg mb-2">SaaS Subscription</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Model user growth, churn, MRR, ARR, and LTV for subscription businesses.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-2">Marketplace Platform</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Simulate GMV, take rate revenue, buyer/seller growth for two-sided marketplaces.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-2">E-commerce Store</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Track traffic, conversion, revenue, COGS, and profitability metrics.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-2">Custom Models</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Build any custom KPI model with flexible expression engine.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
