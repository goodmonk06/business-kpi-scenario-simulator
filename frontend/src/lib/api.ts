/**
 * API client for backend communication
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

async function fetchApi<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return data;
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message || 'Network error',
    };
  }
}

// Projects
export const projectsApi = {
  list: () => fetchApi('/projects'),
  get: (id: string) => fetchApi(`/projects/${id}`),
  create: (data: { name: string; description?: string }) =>
    fetchApi('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { name?: string; description?: string }) =>
    fetchApi(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi(`/projects/${id}`, {
      method: 'DELETE',
    }),
};

// KPI Definitions
export const kpisApi = {
  list: (projectId: string) => fetchApi(`/projects/${projectId}/kpis`),
  create: (data: {
    projectId: string;
    key: string;
    formulaExpression: string;
    metaJson?: any;
  }) =>
    fetchApi('/kpis', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { key?: string; formulaExpression?: string; metaJson?: any }) =>
    fetchApi(`/kpis/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi(`/kpis/${id}`, {
      method: 'DELETE',
    }),
  validate: (formula: string) =>
    fetchApi('/kpis/validate', {
      method: 'POST',
      body: JSON.stringify({ formula }),
    }),
};

// Scenarios
export const scenariosApi = {
  list: (projectId: string) => fetchApi(`/projects/${projectId}/scenarios`),
  get: (id: string) => fetchApi(`/scenarios/${id}`),
  create: (data: {
    projectId: string;
    name: string;
    descriptionMarkdown?: string;
    parametersJson: any;
  }) =>
    fetchApi('/scenarios', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: string, data: { name?: string; descriptionMarkdown?: string; parametersJson?: any }) =>
    fetchApi(`/scenarios/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchApi(`/scenarios/${id}`, {
      method: 'DELETE',
    }),
  simulate: (id: string) =>
    fetchApi(`/scenarios/${id}/simulate`, {
      method: 'POST',
    }),
  suggest: (description: string, projectId?: string) =>
    fetchApi('/scenarios/suggest', {
      method: 'POST',
      body: JSON.stringify({ description, projectId }),
    }),
};

// Simulations
export const simulationsApi = {
  get: (id: string) => fetchApi(`/simulations/${id}`),
  list: (scenarioId: string) => fetchApi(`/scenarios/${scenarioId}/simulations`),
  delete: (id: string) =>
    fetchApi(`/simulations/${id}`, {
      method: 'DELETE',
    }),
};
