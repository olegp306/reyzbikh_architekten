type ApiPlaybookItem = {
  id: string;
  name: string;
  objective: string;
  trigger: string;
  steps: string;
  templates: string;
  requiredData: string;
  generatedOutputs: string;
  status: string;
  safetyMode: string;
};

type ApiPlaybookListResponse = {
  items: ApiPlaybookItem[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type PlaybookLibraryRow = {
  id: string;
  name: string;
  objective: string;
  trigger: string;
  steps: string[];
  templatePreview: string;
  safetyMode: string;
  status: string;
  outputs: string;
};

export type PlaybookLibraryViewModel = {
  rows: PlaybookLibraryRow[];
  total: number;
  activeTotal: number;
  draftTotal: number;
  reviewRequiredTotal: number;
};

function splitWorkflowList(value: string): string[] {
  return value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function createPlaybookLibraryViewModelFromApi(response: ApiPlaybookListResponse): PlaybookLibraryViewModel {
  const rows = response.items.map((item) => ({
    id: item.id,
    name: item.name,
    objective: item.objective,
    trigger: item.trigger,
    steps: splitWorkflowList(item.steps),
    templatePreview: item.templates,
    safetyMode: item.safetyMode,
    status: item.status,
    outputs: item.generatedOutputs
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    activeTotal: rows.filter((item) => item.status === "active").length,
    draftTotal: rows.filter((item) => item.status === "draft").length,
    reviewRequiredTotal: rows.filter((item) => item.safetyMode === "review_required").length
  };
}

export async function loadPlaybookLibraryViewModel(): Promise<PlaybookLibraryViewModel> {
  const response = await fetch("/api/playbooks");

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createPlaybookLibraryViewModelFromApi((await response.json()) as ApiPlaybookListResponse);
}
