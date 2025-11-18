'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { projectsApi, kpisApi, scenariosApi } from '@/lib/api';
import { Project, KpiDefinition, Scenario, ScenarioSuggestion } from '@/types';

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'kpis' | 'scenarios'>('kpis');

  // KPI state
  const [showKpiModal, setShowKpiModal] = useState(false);
  const [newKpi, setNewKpi] = useState({ key: '', formulaExpression: '', description: '' });

  // Scenario state
  const [showScenarioModal, setShowScenarioModal] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [suggestDescription, setSuggestDescription] = useState('');
  const [suggestion, setSuggestion] = useState<ScenarioSuggestion | null>(null);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    setLoading(true);
    const response = await projectsApi.get(projectId);
    if (response.success && response.data) {
      setProject(response.data);
    }
    setLoading(false);
  };

  const handleCreateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    const response = await kpisApi.create({
      projectId,
      key: newKpi.key,
      formulaExpression: newKpi.formulaExpression,
      metaJson: { description: newKpi.description },
    });
    if (response.success) {
      setShowKpiModal(false);
      setNewKpi({ key: '', formulaExpression: '', description: '' });
      loadProject();
    } else {
      alert(response.error || 'Failed to create KPI');
    }
  };

  const handleDeleteKpi = async (id: string) => {
    if (!confirm('Delete this KPI?')) return;
    const response = await kpisApi.delete(id);
    if (response.success) {
      loadProject();
    }
  };

  const handleCreateScenario = async () => {
    const name = prompt('Scenario name:');
    if (!name) return;

    const response = await scenariosApi.create({
      projectId,
      name,
      parametersJson: {
        timeSteps: 12,
        initialValues: {},
        constants: {},
      },
    });

    if (response.success && response.data) {
      router.push(`/scenarios/${response.data.id}`);
    }
  };

  const handleSuggest = async () => {
    if (!suggestDescription) return;

    const response = await scenariosApi.suggest(suggestDescription, projectId);
    if (response.success && response.data) {
      setSuggestion(response.data);
    }
  };

  const handleApplySuggestion = async () => {
    if (!suggestion) return;

    // Create KPIs
    for (const kpi of suggestion.kpis) {
      await kpisApi.create({
        projectId,
        key: kpi.key,
        formulaExpression: kpi.formula,
        metaJson: {
          description: kpi.description,
          displayName: kpi.displayName,
        },
      });
    }

    // Create scenario
    const response = await scenariosApi.create({
      projectId,
      name: 'AI Suggested Scenario',
      descriptionMarkdown: suggestion.description,
      parametersJson: suggestion.parameters,
    });

    if (response.success && response.data) {
      setShowSuggestModal(false);
      setSuggestion(null);
      setSuggestDescription('');
      router.push(`/scenarios/${response.data.id}`);
    }
  };

  const handleDeleteScenario = async (id: string) => {
    if (!confirm('Delete this scenario?')) return;
    const response = await scenariosApi.delete(id);
    if (response.success) {
      loadProject();
    }
  };

  if (loading || !project) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <Link href="/projects" className="text-blue-600 hover:text-blue-700 mb-2 inline-block">
          ← Back to Projects
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
        {project.description && (
          <p className="text-gray-600 dark:text-gray-400 mt-2">{project.description}</p>
        )}
      </div>

      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('kpis')}
            className={`pb-2 px-1 border-b-2 font-medium ${
              activeTab === 'kpis'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            KPI Definitions ({project.kpiDefinitions?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('scenarios')}
            className={`pb-2 px-1 border-b-2 font-medium ${
              activeTab === 'scenarios'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Scenarios ({project.scenarios?.length || 0})
          </button>
        </div>
      </div>

      {activeTab === 'kpis' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">KPI Definitions</h2>
            <button onClick={() => setShowKpiModal(true)} className="btn btn-primary">
              + Add KPI
            </button>
          </div>

          {!project.kpiDefinitions || project.kpiDefinitions.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">No KPIs defined yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {project.kpiDefinitions.map((kpi) => (
                <div key={kpi.id} className="card">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{kpi.key}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                          {kpi.formulaExpression}
                        </code>
                      </p>
                      {kpi.metaJson?.description && (
                        <p className="text-sm text-gray-500 mt-2">{kpi.metaJson.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteKpi(kpi.id)}
                      className="text-red-600 hover:text-red-700 text-sm ml-4"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'scenarios' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Scenarios</h2>
            <div className="flex gap-2">
              <button onClick={() => setShowSuggestModal(true)} className="btn btn-secondary">
                🤖 AI Suggest
              </button>
              <button onClick={handleCreateScenario} className="btn btn-primary">
                + New Scenario
              </button>
            </div>
          </div>

          {!project.scenarios || project.scenarios.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">No scenarios created yet.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {project.scenarios.map((scenario) => (
                <div key={scenario.id} className="card">
                  <div className="flex justify-between items-start mb-2">
                    <Link href={`/scenarios/${scenario.id}`}>
                      <h3 className="font-semibold text-lg hover:text-blue-600">
                        {scenario.name}
                      </h3>
                    </Link>
                    <button
                      onClick={() => handleDeleteScenario(scenario.id)}
                      className="text-red-600 hover:text-red-700 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-sm text-gray-500">
                    {scenario._count?.simulationRuns || 0} runs
                  </p>
                  <Link
                    href={`/scenarios/${scenario.id}`}
                    className="btn btn-secondary w-full mt-4"
                  >
                    View
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* KPI Modal */}
      {showKpiModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Add KPI Definition</h2>
            <form onSubmit={handleCreateKpi}>
              <div className="mb-4">
                <label className="label">Key (e.g., mrr, users, arpu)</label>
                <input
                  type="text"
                  className="input"
                  value={newKpi.key}
                  onChange={(e) => setNewKpi({ ...newKpi, key: e.target.value })}
                  required
                />
              </div>
              <div className="mb-4">
                <label className="label">Formula Expression</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., users * arpu"
                  value={newKpi.formulaExpression}
                  onChange={(e) => setNewKpi({ ...newKpi, formulaExpression: e.target.value })}
                  required
                />
              </div>
              <div className="mb-6">
                <label className="label">Description (optional)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={newKpi.description}
                  onChange={(e) => setNewKpi({ ...newKpi, description: e.target.value })}
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn btn-primary flex-1">
                  Add KPI
                </button>
                <button
                  type="button"
                  onClick={() => setShowKpiModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Suggest Modal */}
      {showSuggestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">AI-Powered Scenario Suggestion</h2>

            {!suggestion ? (
              <div>
                <label className="label">Describe your business:</label>
                <textarea
                  className="input"
                  rows={4}
                  placeholder="e.g., B2B SaaS with 5% monthly growth and 2% churn, $50 ARPU..."
                  value={suggestDescription}
                  onChange={(e) => setSuggestDescription(e.target.value)}
                />
                <div className="flex gap-3 mt-4">
                  <button onClick={handleSuggest} className="btn btn-primary flex-1">
                    Get AI Suggestions
                  </button>
                  <button
                    onClick={() => {
                      setShowSuggestModal(false);
                      setSuggestDescription('');
                    }}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-gray-600 dark:text-gray-400 mb-4">{suggestion.description}</p>

                <h3 className="font-semibold text-lg mb-2">Suggested KPIs:</h3>
                <div className="space-y-2 mb-4">
                  {suggestion.kpis.map((kpi, i) => (
                    <div key={i} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                      <div className="font-medium">{kpi.displayName}</div>
                      <code className="text-sm text-gray-600 dark:text-gray-400">
                        {kpi.formula}
                      </code>
                      <div className="text-sm text-gray-500 mt-1">{kpi.description}</div>
                    </div>
                  ))}
                </div>

                <h3 className="font-semibold text-lg mb-2">Parameters:</h3>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded mb-4">
                  <div className="text-sm">
                    <div>Time Steps: {suggestion.parameters.timeSteps}</div>
                    <div className="mt-2">
                      Initial Values: {JSON.stringify(suggestion.parameters.initialValues)}
                    </div>
                    <div className="mt-2">
                      Constants: {JSON.stringify(suggestion.parameters.constants)}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={handleApplySuggestion} className="btn btn-primary flex-1">
                    Apply Suggestion
                  </button>
                  <button
                    onClick={() => {
                      setSuggestion(null);
                      setSuggestDescription('');
                    }}
                    className="btn btn-secondary flex-1"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => {
                      setShowSuggestModal(false);
                      setSuggestion(null);
                      setSuggestDescription('');
                    }}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
