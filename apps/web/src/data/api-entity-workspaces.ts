export type EntityWorkspaceName = "clients" | "projects" | "cold-targets";

type ApiEntityListResponse = {
  items: Array<Record<string, unknown>>;
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type EntityWorkspaceRow = {
  id: string;
  title: string;
  detail: string;
  status: string;
  meta: string;
  note: string;
};

export type EntityWorkspaceKpi = {
  label: string;
  value: string;
  hint: string;
};

export type EntityWorkspaceViewModel = {
  title: "Clients" | "Projects" | "Cold Targets";
  rows: EntityWorkspaceRow[];
  total: number;
  kpis: EntityWorkspaceKpi[];
};

export type EntityWorkspaceQuery = {
  dueBefore?: string;
};

export type ConvertColdTargetResult = {
  created: boolean;
  client: {
    id: string;
  };
  lead: {
    id: string;
  };
  target: {
    id: string;
    outcome: string;
  };
};

export type LogColdTargetTouchResult = {
  target: {
    id: string;
    currentTouch?: number;
    nextTouchDate?: string;
  };
  nextTaskId: string;
};

export type RecordColdTargetResponseResult = {
  target: {
    id: string;
    outcome?: string;
    nextTouchDate?: string;
  };
  activity: {
    id: string;
  };
  task?: {
    id: string;
    taskType?: string;
  };
};

export type ProjectWorkspaceLinksInput = {
  driveLink?: string;
  telegramLink?: string;
  whatsappLink?: string;
  hubstaffLink?: string;
  analysisLink?: string;
};

export type SaveProjectWorkspaceLinksResult = {
  item: {
    id: string;
    workspaceChecklist?: string;
    driveLink?: string;
    telegramLink?: string;
    whatsappLink?: string;
    hubstaffLink?: string;
    analysisLink?: string;
  };
};

export type AssignProjectTeamMemberInput = {
  personName: string;
  role: string;
  email?: string;
};

export type AssignProjectTeamMemberResult = {
  item: {
    id: string;
    role: string;
  };
  project: {
    id: string;
    currentPhase?: string;
  };
};

export type ProjectWorkspaceReadiness = {
  projectId: string;
  ready: boolean;
  checklist: string;
  openSetupTasks: number;
  requiredLinks: Array<{
    field: string;
    complete: boolean;
  }>;
  teamRoles: Array<{
    role: string;
    assigned: boolean;
  }>;
};

export const coldTouchActions = [
  { channel: "email", label: "Email" },
  { channel: "linkedin", label: "LinkedIn" },
  { channel: "call", label: "Call" }
] as const;

const titles: Record<EntityWorkspaceName, EntityWorkspaceViewModel["title"]> = {
  clients: "Clients",
  projects: "Projects",
  "cold-targets": "Cold Targets"
};

const currencyFormatter = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0
});

function text(value: unknown, fallback = "-"): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function formatCurrency(value: number): string {
  return `${currencyFormatter.format(value)} EUR`;
}

function formatDate(value?: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    return "";
  }

  const [year, month, day] = value.split("-");

  if (!year || !month || !day) {
    return value;
  }

  return `${day}.${month}`;
}

function createClientRow(client: Record<string, unknown>): EntityWorkspaceRow {
  return {
    id: text(client.id),
    title: text(client.name, "Unknown client"),
    detail: `${text(client.clientType, "unknown")} - ${text(client.language, "unknown")}`,
    status: text(client.source, "source unknown"),
    meta: [client.email, client.whatsapp ?? client.phone].map((value) => text(value, "")).filter(Boolean).join(" - ") || "-",
    note: text(client.notes)
  };
}

function createProjectRow(project: Record<string, unknown>): EntityWorkspaceRow {
  const gross = numberValue(project.totalGrossEur);
  const valueNote = gross > 0 ? `${formatCurrency(gross)} gross` : "Gross value pending";
  const workspaceChecklist = text(project.workspaceChecklist, "");

  return {
    id: text(project.id),
    title: text(project.projectName, "Untitled project"),
    detail: `${text(project.projectAddress)} - ${text(project.lphScope, "LP scope")}`,
    status: text(project.status, "draft"),
    meta: text(project.currentPhase, "phase pending"),
    note: workspaceChecklist ? `${valueNote} - ${workspaceChecklist}` : valueNote
  };
}

function createColdTargetRow(target: Record<string, unknown>): EntityWorkspaceRow {
  const dueDate = formatDate(target.nextTouchDate);
  const note = text(target.notesResearch);

  return {
    id: text(target.id),
    title: text(target.companyName, "Unknown target"),
    detail: `${text(target.region)} - ${text(target.contactPerson, "contact open")}`,
    status: text(target.outcome, "not_started"),
    meta: `Touch ${numberValue(target.currentTouch)} - fit ${numberValue(target.fitScore)}${dueDate ? ` - due ${dueDate}` : ""}`,
    note: dueDate ? `Due ${dueDate} - ${note}` : note
  };
}

function createRows(kind: EntityWorkspaceName, items: Array<Record<string, unknown>>): EntityWorkspaceRow[] {
  if (kind === "clients") {
    return items.map(createClientRow);
  }

  if (kind === "projects") {
    return items.map(createProjectRow);
  }

  return items.map(createColdTargetRow);
}

function createKpis(kind: EntityWorkspaceName, rows: EntityWorkspaceRow[], total: number, items: Array<Record<string, unknown>>): EntityWorkspaceKpi[] {
  if (kind === "clients") {
    return [
      { label: "Clients", value: String(total), hint: "People and companies" },
      { label: "Private", value: String(items.filter((client) => client.clientType === "private").length), hint: "Private Bauherrschaft" },
      { label: "Bautraeger", value: String(items.filter((client) => client.clientType === "bautraeger").length), hint: "B2B clients" }
    ];
  }

  if (kind === "projects") {
    const grossTotal = items.reduce((sum, project) => sum + numberValue(project.totalGrossEur), 0);

    return [
      { label: "Projects", value: String(total), hint: "Signed workspaces" },
      { label: "Active", value: String(rows.filter((project) => project.status === "active").length), hint: "In operation" },
      { label: "Gross", value: formatCurrency(grossTotal), hint: "Visible pipeline value" }
    ];
  }

  return [
    { label: "Targets", value: String(total), hint: "Bautraeger cadence" },
    { label: "High priority", value: String(items.filter((target) => target.priority === "high").length), hint: "Best next outreach" },
    { label: "Interested", value: String(rows.filter((target) => target.status === "responded_interested").length), hint: "Ready to convert" }
  ];
}

export function createEntityWorkspaceViewModelFromApi(
  kind: EntityWorkspaceName,
  response: ApiEntityListResponse
): EntityWorkspaceViewModel {
  const rows = createRows(kind, response.items);
  const total = response.meta?.total ?? response.items.length;

  return {
    title: titles[kind],
    rows,
    total,
    kpis: createKpis(kind, rows, total, response.items)
  };
}

function createEntityWorkspacePath(kind: EntityWorkspaceName, query: EntityWorkspaceQuery = {}) {
  const params = new URLSearchParams();

  if (kind === "cold-targets" && query.dueBefore) {
    params.set("dueBefore", query.dueBefore);
  }

  const queryString = params.toString();
  return queryString ? `/api/${kind}?${queryString}` : `/api/${kind}`;
}

export async function loadEntityWorkspaceViewModel(kind: EntityWorkspaceName, query?: EntityWorkspaceQuery): Promise<EntityWorkspaceViewModel> {
  const response = await fetch(createEntityWorkspacePath(kind, query));

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createEntityWorkspaceViewModelFromApi(kind, (await response.json()) as ApiEntityListResponse);
}

export async function loadProjectWorkspaceReadiness(id: string): Promise<ProjectWorkspaceReadiness> {
  const response = await fetch(`/api/projects/${id}/workspace-readiness`);

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<ProjectWorkspaceReadiness>;
}

export async function convertColdTarget(id: string): Promise<ConvertColdTargetResult> {
  const response = await fetch(`/api/cold-targets/${id}/convert`, { method: "POST" });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<ConvertColdTargetResult>;
}

export async function logColdTargetTouch(id: string, channel: string, summary: string): Promise<LogColdTargetTouchResult> {
  const response = await fetch(`/api/cold-targets/${id}/touch`, {
    body: JSON.stringify({ channel, summary }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<LogColdTargetTouchResult>;
}

export async function recordColdTargetResponse(
  id: string,
  outcome: string,
  summary: string
): Promise<RecordColdTargetResponseResult> {
  const response = await fetch(`/api/cold-targets/${id}/response`, {
    body: JSON.stringify({ outcome, summary }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<RecordColdTargetResponseResult>;
}

export async function saveProjectWorkspaceLinks(
  id: string,
  input: ProjectWorkspaceLinksInput
): Promise<SaveProjectWorkspaceLinksResult> {
  const response = await fetch(`/api/projects/${id}/workspace-links`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<SaveProjectWorkspaceLinksResult>;
}

export async function assignProjectTeamMember(
  id: string,
  input: AssignProjectTeamMemberInput
): Promise<AssignProjectTeamMemberResult> {
  const response = await fetch(`/api/projects/${id}/team-members`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<AssignProjectTeamMemberResult>;
}
