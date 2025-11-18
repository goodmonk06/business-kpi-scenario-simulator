'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { scenariosApi } from '@/lib/api';
import { Scenario, SimulationRun } from '@/types';
import SimulationChart from '@/components/SimulationChart';

export default function ScenarioDetailPage() {
  const params = useParams();
  const scenarioId = params.id as string;

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [latestRun, setLatestRun] = useState<SimulationRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [parameters, setParameters] = useState<string>('');
  const [selectedKpis, setSelectedKpis] = useState<string[]>([]);

  useEffect(() => {
    loadScenario();
  }, [scenarioId]);

  const loadScenario = async () => {
    setLoading(true);
    const response = await scenariosApi.get(scenarioId);
    if (response.success && response.data) {
      setScenario(response.data);
      setParameters(JSON.stringify(response.data.parametersJson, null, 2));

      // Get latest simulation run
      if (response.data.simulationRuns && response.data.simulationRuns.length > 0) {
        setLatestRun(response.data.simulationRuns[0]);

        // Initialize selected KPIs
        if (response.data.simulationRuns[0].resultJson?.kpis) {
          setSelectedKpis(Object.keys(response.data.simulationRuns[0].resultJson.kpis));
        }
      }
    }
    setLoading(false);
  };

  const handleRunSimulation = async () => {
    setSimulating(true);
    const response = await scenariosApi.simulate(scenarioId);
    if (response.success && response.data) {
      setLatestRun(response.data);
      if (response.data.resultJson?.kpis) {
        setSelectedKpis(Object.keys(response.data.resultJson.kpis));
      }
      loadScenario();
    } else {
      alert(response.error || 'Simulation failed');
    }
    setSimulating(false);
  };

  const handleUpdateParameters = async () => {
    try {
      const parametersJson = JSON.parse(parameters);
      const response = await scenariosApi.update(scenarioId, { parametersJson });
      if (response.success) {
        setEditMode(false);
        loadScenario();
      } else {
        alert(response.error || 'Failed to update parameters');
      }
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  const toggleKpi = (kpi: string) => {
    setSelectedKpis((prev) =>
      prev.includes(kpi) ? prev.filter((k) => k !== kpi) : [...prev, kpi]
    );
  };

  if (loading || !scenario) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div>
      <Link
        href={`/projects/${scenario.projectId}`}
        className="text-blue-600 hover:text-blue-700 mb-4 inline-block"
      >
        ← Back to Project
      </Link>

      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{scenario.name}</h1>
          {scenario.descriptionMarkdown && (
            <p className="text-gray-600 dark:text-gray-400 mt-2">{scenario.descriptionMarkdown}</p>
          )}
        </div>
        <button
          onClick={handleRunSimulation}
          disabled={simulating}
          className="btn btn-primary"
        >
          {simulating ? 'Running...' : '▶ Run Simulation'}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Parameters Panel */}
        <div className="lg:col-span-1">
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Parameters</h2>
              <button
                onClick={() => (editMode ? handleUpdateParameters() : setEditMode(true))}
                className="btn btn-secondary text-sm"
              >
                {editMode ? 'Save' : 'Edit'}
              </button>
            </div>

            {editMode ? (
              <div>
                <textarea
                  className="input font-mono text-sm"
                  rows={20}
                  value={parameters}
                  onChange={(e) => setParameters(e.target.value)}
                />
                <button
                  onClick={() => {
                    setEditMode(false);
                    setParameters(JSON.stringify(scenario.parametersJson, null, 2));
                  }}
                  className="btn btn-secondary w-full mt-2"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <pre className="bg-gray-50 dark:bg-gray-700 p-3 rounded text-sm overflow-x-auto">
                {parameters}
              </pre>
            )}
          </div>

          {/* KPI Definitions */}
          {scenario.project?.kpiDefinitions && (
            <div className="card mt-4">
              <h2 className="text-xl font-semibold mb-4">KPI Formulas</h2>
              <div className="space-y-3 text-sm">
                {scenario.project.kpiDefinitions.map((kpi) => (
                  <div key={kpi.id}>
                    <div className="font-medium">{kpi.key}</div>
                    <code className="text-xs text-gray-600 dark:text-gray-400">
                      {kpi.formulaExpression}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2">
          {!latestRun || !latestRun.resultJson ? (
            <div className="card text-center py-12">
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                No simulation results yet. Run a simulation to see results!
              </p>
              <button onClick={handleRunSimulation} className="btn btn-primary">
                Run First Simulation
              </button>
            </div>
          ) : (
            <div>
              {/* Chart */}
              <div className="card mb-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">Time Series Chart</h2>
                  <div className="text-sm text-gray-500">
                    Last run: {new Date(latestRun.finishedAt || latestRun.startedAt).toLocaleString()}
                  </div>
                </div>

                {/* KPI Toggles */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {Object.keys(latestRun.resultJson.kpis).map((kpi) => (
                    <button
                      key={kpi}
                      onClick={() => toggleKpi(kpi)}
                      className={`px-3 py-1 rounded text-sm ${
                        selectedKpis.includes(kpi)
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {kpi}
                    </button>
                  ))}
                </div>

                <SimulationChart result={latestRun.resultJson} selectedKpis={selectedKpis} />
              </div>

              {/* Summary Table */}
              <div className="card">
                <h2 className="text-xl font-semibold mb-4">Summary Statistics</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-2">KPI</th>
                        <th className="text-right py-2">Initial</th>
                        <th className="text-right py-2">Final</th>
                        <th className="text-right py-2">Growth</th>
                        <th className="text-right py-2">Avg</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(latestRun.resultJson.kpis).map(([kpi, values]) => {
                        const initial = values[0];
                        const final = values[values.length - 1];
                        const growth = initial !== 0 ? ((final - initial) / initial) * 100 : 0;
                        const avg = values.reduce((sum, v) => sum + v, 0) / values.length;

                        return (
                          <tr key={kpi} className="border-b border-gray-100 dark:border-gray-800">
                            <td className="py-2 font-medium">{kpi}</td>
                            <td className="text-right">{initial.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                            <td className="text-right">{final.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                            <td className={`text-right ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
                            </td>
                            <td className="text-right">{avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Runs */}
      {scenario.simulationRuns && scenario.simulationRuns.length > 1 && (
        <div className="card mt-6">
          <h2 className="text-xl font-semibold mb-4">Recent Simulation Runs</h2>
          <div className="space-y-2">
            {scenario.simulationRuns.slice(0, 5).map((run) => (
              <div
                key={run.id}
                className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded"
              >
                <div className="text-sm">
                  <div>Started: {new Date(run.startedAt).toLocaleString()}</div>
                  {run.finishedAt && (
                    <div className="text-gray-500 text-xs">
                      Completed: {new Date(run.finishedAt).toLocaleString()}
                    </div>
                  )}
                </div>
                {run.id === latestRun?.id && (
                  <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                    Current
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
