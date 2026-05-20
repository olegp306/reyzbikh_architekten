import type { DashboardMetric, LeadEvent, LeadField, LeadRow } from "./sample-crm";

type ApiMetric = {
  label: string;
  value: number;
  hint: string;
};

type ApiLead = {
  id: string;
  clientName?: string;
  clientLanguage?: string;
  clientNotes?: string;
  preferredLanguage?: string;
  detectedLanguage?: string;
  replyLanguage?: string;
  createdDate: string;
  temperature: string;
  requestType: string;
  urgency: string;
  bgfM2?: number;
  wohnflaecheM2?: number;
  projectAddress?: string;
  isStandard: boolean;
  status: string;
  outcome: string;
  rawInput?: string;
  leadIntelligence?: {
    summary?: string;
    clientProfile?: string;
    requestUnderstanding?: string;
    knownFacts?: string;
    missingInformation?: string;
    risksOrFlags?: string;
    suggestedNextReply?: string;
    internalPromptNotes?: string;
  };
  missingData?: string;
  followupDate?: string;
};

export type CreateLeadInput = Omit<ApiLead, "clientName"> & {
  clientId: string;
};

export type UpdateLeadInput = Partial<Pick<ApiLead, "status" | "outcome" | "temperature" | "urgency" | "missingData" | "followupDate">>;

export type LeadListQuery = {
  search?: string;
  status?: string;
  sort?: "newest" | "client" | "status";
  limit?: number;
  offset?: number;
};

export type ImportCrmPayload = {
  resources: Record<string, unknown[]>;
};

export type ImportCrmResult = {
  dryRun: boolean;
  created: number;
  skipped: number;
  errors: Array<{
    resource: string;
    id?: string;
    message: string;
  }>;
  resources: Record<
    string,
    {
      created: number;
      skipped: number;
      errors: number;
    }
  >;
};

export type CompleteTaskInput = {
  outcome?: string;
  summary?: string;
};

export type CompleteTaskResult = {
  task: {
    id: string;
    status: string;
  };
  lead?: {
    id: string;
    outcome?: string;
    status?: string;
  };
};

export type GenerateKpDraftResult = {
  item: {
    id: string;
    documentStatus: string;
  };
  lead: {
    id: string;
    status: string;
  };
};

export type SendKpResult = {
  lead: {
    id: string;
    status: string;
    followupDate?: string;
  };
  document?: {
    id: string;
    documentStatus: string;
  };
};

export type RegisterKpDocumentInput = {
  title?: string;
  fileLink?: string;
  amountNetEur?: number;
  amountGrossEur?: number;
  language?: string;
};

export type RegisterKpDocumentResult = {
  item: {
    id: string;
    documentStatus: string;
  };
  lead: {
    id: string;
    status: string;
  };
};

export type RequestLeadMissingInfoResult = {
  lead: {
    id: string;
    status: string;
    followupDate?: string;
  };
  task: {
    id: string;
    status: string;
  };
  activity: {
    id: string;
  };
};

export type LeadPricePreviewResult = {
  leadId: string;
  priceRowId?: string;
  bgfM2?: number;
  amountNetEur?: number;
  amountGrossEur?: number;
  canGenerateKp: boolean;
  reason?: string;
};

export type ApproveActionPlanInput = {
  dueDate?: string;
};

export type ApproveActionPlanResult = {
  item: {
    id: string;
    status: string;
  };
  task: {
    id: string;
    status: string;
  };
};

export type CreateResearchNoteInput = {
  source?: string;
  sourceUrl?: string;
  brief: string;
};

export type CreateResearchNoteResult = ApiResearchNote;

export type CreateTaskPlanInput = {
  prompt: string;
  dueDate?: string;
};

export type CreateTaskPlanResult = {
  task: {
    id: string;
    status: string;
  };
  activity: {
    id: string;
  };
};

type ApiDashboardResponse = {
  metrics: ApiMetric[];
};

type ApiLeadListResponse = {
  items: ApiLead[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

type ApiLeadDetailResponse = {
  item: ApiLead;
};

type ApiActivity = {
  id: string;
  subject: string;
  summary: string;
};

type ApiTask = {
  id: string;
  title: string;
  description: string;
  dueDate?: string;
  status?: string;
};

type ApiDocument = {
  id: string;
  title: string;
  documentStatus: string;
};

type ApiProject = {
  id: string;
  projectName: string;
  status: string;
};

type ApiResearchNote = {
  id: string;
  source: string;
  signal: string;
  suggestedHook: string;
  status: string;
};

type ApiActionPlan = {
  id: string;
  objective: string;
  steps: string;
  schedule: string;
  draftMessage: string;
  status: string;
  safetyMode: string;
};

export type ActionPlanPromptResult = ApiActionPlan;

type ApiLeadRelatedResponse = {
  activities: ApiActivity[];
  tasks: ApiTask[];
  documents: ApiDocument[];
  projects?: ApiProject[];
  researchNotes?: ApiResearchNote[];
  actionPlans?: ApiActionPlan[];
};

export type ApiCrmPayload = {
  dashboard: ApiDashboardResponse;
  leads: ApiLeadListResponse;
  selectedLead?: ApiLead;
  selectedLeadRelated?: ApiLeadRelatedResponse;
};

export type CrmViewModel = {
  dashboardMetrics: DashboardMetric[];
  leadRows: LeadRow[];
  leadTotal: number;
  leadLimit: number;
  leadOffset: number;
  selectedLead: {
    id: string;
    title: string;
    subtitle: string;
    status: string;
    statusTone: LeadRow["statusTone"];
    statusValue: string;
    fields: LeadField[];
    intelligence: {
      preferredLanguage: string;
      detectedLanguage: string;
      replyLanguage: string;
      originalInput: string;
      summary: string;
      clientProfile: string;
      requestUnderstanding: string;
      knownFacts: string;
      missingInformation: string;
      risksOrFlags: string;
      suggestedNextReply: string;
      sourcePrompt: string;
      importantFacts: string[];
      suggestedApproach: string;
    };
  };
  selectedLeadEvents: LeadEvent[];
};

const statusLabels: Record<string, Pick<LeadRow, "status" | "statusTone">> = {
  new: { status: "New", statusTone: "active" },
  kp_sent: { status: "KP sent", statusTone: "sent" },
  kp_draft_created: { status: "KP draft", statusTone: "active" },
  kp_manual: { status: "Manual price", statusTone: "hot" },
  needs_info: { status: "Needs info", statusTone: "active" },
  won: { status: "Converted", statusTone: "project" },
  lost: { status: "Lost", statusTone: "lost" }
};

function formatRequestType(value: string): string {
  const labels: Record<string, string> = {
    efh_standard: "EFH standard",
    efh_bauvoranfrage: "EFH Bauvoranfrage",
    bautraeger_mfh: "Bautraeger MFH"
  };

  return labels[value] ?? value.replaceAll("_", " ");
}

function formatDate(value?: string): string {
  if (!value) {
    return "-";
  }

  const [year, month, day] = value.split("-");

  if (!year || !month || !day) {
    return value;
  }

  return `${day}.${month}`;
}

function leadStatus(lead: ApiLead): Pick<LeadRow, "status" | "statusTone"> {
  return statusLabels[lead.status] ?? { status: "Needs info", statusTone: "active" };
}

function createLeadRow(lead: ApiLead, selected: boolean): LeadRow {
  const status = leadStatus(lead);

  return {
    id: lead.id,
    client: lead.clientName ?? "Unknown client",
    meta: `${lead.temperature} · ${lead.urgency}`,
    request: formatRequestType(lead.requestType),
    bgf: lead.bgfM2 ? `${lead.bgfM2} m2` : "-",
    status: status.status,
    statusTone: status.statusTone,
    nextTask: lead.followupDate ? "Follow-up" : "Review",
    nextTaskDate: lead.followupDate ? formatDate(lead.followupDate) : "Open",
    owner: "Katya",
    selected
  };
}

function textValue(value: unknown, fallback = "-"): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function createSelectedLead(lead: ApiLead | undefined) {
  const current = lead ?? {
    id: "-",
    clientName: "No lead selected",
    createdDate: "",
    temperature: "unknown",
    requestType: "other",
    urgency: "medium",
    isStandard: false,
    status: "needs_info",
    outcome: "unknown"
  };
  const status = leadStatus(current);
  const preferredLanguage = textValue(current.preferredLanguage ?? current.clientLanguage, "unknown");
  const detectedLanguage = textValue(current.detectedLanguage, preferredLanguage);
  const replyLanguage = textValue(current.replyLanguage, preferredLanguage);
  const intelligence = current.leadIntelligence ?? {};
  const missingData = current.missingData?.split(",")[0]?.trim();
  const missingInformation = textValue(intelligence.missingInformation ?? current.missingData);
  const suggestedNextReply = textValue(
    intelligence.suggestedNextReply,
    missingData
      ? `Send a concise follow-up in ${replyLanguage} asking only for the missing data.`
      : `Prepare a tailored ${replyLanguage} reply using the known project facts.`
  );
  const knownFacts = textValue(intelligence.knownFacts, "-");
  const importantFacts = [
    `Request: ${formatRequestType(current.requestType)}`,
    current.bgfM2 ? `BGF: ${current.bgfM2} m2` : undefined,
    missingInformation !== "-" ? `Missing: ${missingInformation}` : undefined,
    current.clientNotes ? `Client note: ${current.clientNotes}` : undefined,
    current.projectAddress ? `Location: ${current.projectAddress}` : undefined
  ].filter((item): item is string => Boolean(item));
  const fields = [
    { label: "Client", value: current.clientName ?? "Unknown client" },
    { label: "Reply language", value: replyLanguage },
    { label: "Detected language", value: detectedLanguage },
    { label: "Temperature", value: current.temperature },
    { label: "BGF", value: current.bgfM2 ? `${current.bgfM2} m2` : "-" },
    { label: "Wohnflaeche", value: current.wohnflaecheM2 ? `${current.wohnflaecheM2} m2` : "-" },
    { label: "Urgency", value: current.urgency },
    { label: "Outcome", value: current.outcome },
    { label: "Project address", value: current.projectAddress ?? "-", full: true },
    { label: "Missing data", value: current.missingData ?? "-", full: true }
  ] satisfies LeadField[];

  return {
    id: current.id,
    title: `${current.id} · ${current.clientName ?? "Unknown client"}`,
    subtitle: `${formatRequestType(current.requestType)} · ${current.isStandard ? "standard" : "manual review"}`,
    status: status.status,
    statusTone: status.statusTone,
    statusValue: current.status,
    fields,
    intelligence: {
      preferredLanguage,
      detectedLanguage,
      replyLanguage,
      originalInput: textValue(current.rawInput),
      summary: textValue(intelligence.summary, "No AI summary captured yet."),
      clientProfile: textValue(intelligence.clientProfile),
      requestUnderstanding: textValue(intelligence.requestUnderstanding),
      knownFacts,
      missingInformation,
      risksOrFlags: textValue(intelligence.risksOrFlags),
      suggestedNextReply,
      sourcePrompt: textValue(intelligence.internalPromptNotes, `Answer in ${replyLanguage} and keep WhatsApp tone concise.`),
      importantFacts,
      suggestedApproach: suggestedNextReply
    }
  };
}

function createSelectedLeadEvents(related: ApiLeadRelatedResponse | undefined): LeadEvent[] {
  const events = [
    ...(related?.activities?.map((activity) => ({
      type: "activity" as const,
      title: activity.subject,
      description: activity.summary
    })) ?? []),
    ...(related?.tasks?.map((task) => ({
      type: "task" as const,
      id: task.id,
      status: task.status,
      title: `Task: ${task.title}`,
      description: `${task.dueDate ? `Due ${formatDate(task.dueDate)} · ` : ""}${task.description}`
    })) ?? []),
    ...(related?.documents?.map((document) => ({
      type: "document" as const,
      title: `Document: ${document.title}`,
      description: `Status: ${document.documentStatus}`
    })) ?? []),
    ...(related?.projects?.map((project) => ({
      type: "project" as const,
      title: `Project: ${project.projectName}`,
      description: `Status: ${project.status}`
    })) ?? []),
    ...(related?.researchNotes?.map((note) => ({
      type: "research" as const,
      title: `Research: ${note.source}`,
      description: `${note.signal} Hook: ${note.suggestedHook}`
    })) ?? []),
    ...(related?.actionPlans?.map((plan) => ({
      type: "plan" as const,
      id: plan.id,
      status: plan.status,
      title: `Plan: ${plan.objective}`,
      description: `${plan.schedule}. Draft: ${plan.draftMessage}`
    })) ?? [])
  ];

  return events.length > 0
    ? events
    : [
        {
          type: "activity" as const,
          title: "API data loaded",
          description: "Dashboard metrics and lead rows are synced from the CRM API."
        }
      ];
}

export function createCrmViewModelFromApi(payload: ApiCrmPayload, selectedLeadId = "L-2026-014"): CrmViewModel {
  const selectedPageLead = payload.leads.items.find((lead) => lead.id === selectedLeadId);
  const selectedDetailLead = payload.selectedLead?.id === selectedLeadId ? payload.selectedLead : undefined;
  const selected = selectedPageLead ?? selectedDetailLead ?? payload.leads.items[0];
  const selectedRowId = selectedPageLead?.id ?? (selectedDetailLead ? undefined : selected?.id);

  return {
    dashboardMetrics: payload.dashboard.metrics.map((metric) => ({
      label: metric.label,
      value: String(metric.value),
      hint: metric.hint
    })),
    leadRows: payload.leads.items.map((lead) => createLeadRow(lead, lead.id === selectedRowId)),
    leadTotal: payload.leads.meta?.total ?? payload.leads.items.length,
    leadLimit: payload.leads.meta?.limit ?? payload.leads.items.length,
    leadOffset: payload.leads.meta?.offset ?? 0,
    selectedLead: createSelectedLead(selected),
    selectedLeadEvents: createSelectedLeadEvents(payload.selectedLeadRelated)
  };
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path);

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<T>;
}

async function createApiError(response: Response): Promise<Error> {
  try {
    const body = (await response.json()) as { error?: { message?: string } };

    if (body.error?.message) {
      return new Error(body.error.message);
    }
  } catch {
    // Fall through to the generic HTTP message.
  }

  return new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
}

function createLeadQueryParams(query: LeadListQuery = {}): URLSearchParams {
  const params = new URLSearchParams();

  if (query.search) {
    params.set("search", query.search);
  }

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.sort) {
    params.set("sort", query.sort);
  }

  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }

  if (query.offset !== undefined) {
    params.set("offset", String(query.offset));
  }

  return params;
}

function createLeadPath(basePath: string, query: LeadListQuery = {}): string {
  const params = createLeadQueryParams(query);
  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

function createLeadListPath(query: LeadListQuery = {}): string {
  return createLeadPath("/api/leads", query);
}

export function createLeadExportPath(query: LeadListQuery = {}): string {
  return createLeadPath("/api/leads/export.csv", query);
}

export async function loadCrmViewModel(query?: LeadListQuery): Promise<CrmViewModel> {
  const [dashboard, leads] = await Promise.all([
    fetchJson<ApiDashboardResponse>("/api/dashboard"),
    fetchJson<ApiLeadListResponse>(createLeadListPath(query))
  ]);

  return createCrmViewModelFromApi({ dashboard, leads });
}

export async function loadCrmViewModelForLead(selectedLeadId: string, query?: LeadListQuery): Promise<CrmViewModel> {
  const [dashboard, leads, selectedLead, selectedLeadRelated] = await Promise.all([
    fetchJson<ApiDashboardResponse>("/api/dashboard"),
    fetchJson<ApiLeadListResponse>(createLeadListPath(query)),
    fetchJson<ApiLeadDetailResponse>(`/api/leads/${selectedLeadId}`),
    fetchJson<ApiLeadRelatedResponse>(`/api/leads/${selectedLeadId}/related`)
  ]);

  return createCrmViewModelFromApi({ dashboard, leads, selectedLead: selectedLead.item, selectedLeadRelated }, selectedLeadId);
}

export async function createLead(input: CreateLeadInput): Promise<ApiLead> {
  const response = await fetch("/api/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  const body = (await response.json()) as { item: ApiLead };
  return body.item;
}

export async function updateLead(id: string, input: UpdateLeadInput): Promise<ApiLead> {
  const response = await fetch(`/api/leads/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  const body = (await response.json()) as { item: ApiLead };
  return body.item;
}

export async function generateKpDraft(id: string): Promise<GenerateKpDraftResult> {
  const response = await fetch(`/api/leads/${id}/generate-kp`, { method: "POST" });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<GenerateKpDraftResult>;
}

export async function previewLeadPrice(id: string): Promise<LeadPricePreviewResult> {
  const response = await fetch(`/api/leads/${id}/price-preview`);

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<LeadPricePreviewResult>;
}

export async function registerKpDocument(id: string, input: RegisterKpDocumentInput): Promise<RegisterKpDocumentResult> {
  const response = await fetch(`/api/leads/${id}/register-kp`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<RegisterKpDocumentResult>;
}

export async function requestLeadMissingInfo(id: string, summary: string): Promise<RequestLeadMissingInfoResult> {
  const response = await fetch(`/api/leads/${id}/request-info`, {
    body: JSON.stringify({ summary }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<RequestLeadMissingInfoResult>;
}

export async function sendKp(id: string, channel = "system"): Promise<SendKpResult> {
  const response = await fetch(`/api/leads/${id}/send-kp`, {
    body: JSON.stringify({ channel }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<SendKpResult>;
}

export async function createActionPlanFromPrompt(leadId: string, prompt: string): Promise<ActionPlanPromptResult> {
  const response = await fetch(`/api/leads/${leadId}/action-plans/from-prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  const body = (await response.json()) as { item: ApiActionPlan };
  return body.item;
}

export async function approveActionPlan(id: string, input: ApproveActionPlanInput = {}): Promise<ApproveActionPlanResult> {
  const response = await fetch(`/api/action-plans/${id}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<ApproveActionPlanResult>;
}

export async function createResearchNoteFromBrief(leadId: string, input: CreateResearchNoteInput): Promise<CreateResearchNoteResult> {
  const response = await fetch(`/api/leads/${leadId}/research-notes/from-brief`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  const body = (await response.json()) as { item: ApiResearchNote };
  return body.item;
}

export async function createTaskPlanFromPrompt(leadId: string, input: CreateTaskPlanInput): Promise<CreateTaskPlanResult> {
  const response = await fetch(`/api/leads/${leadId}/tasks/from-prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<CreateTaskPlanResult>;
}

export async function importCrmJson(input: ImportCrmPayload, dryRun: boolean): Promise<ImportCrmResult> {
  const response = await fetch("/api/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, dryRun })
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<ImportCrmResult>;
}

export async function completeTask(id: string, input: CompleteTaskInput): Promise<CompleteTaskResult> {
  const response = await fetch(`/api/tasks/${id}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.json() as Promise<CompleteTaskResult>;
}
