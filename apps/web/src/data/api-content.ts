export type ContentListQuery = {
  status?: string;
  contentType?: string;
  owner?: string;
};

export type CreateContentCaseInput = {
  coreIdea: string;
  contentType: string;
  recommendedChannels: string;
  owner: string;
  projectId?: string;
  leadId?: string;
  languageSource?: string;
  transcript?: string;
  missingMaterials?: string;
};

type ApiContentCase = {
  id: string;
  caseDate?: string;
  contentType?: string;
  coreIdea: string;
  recommendedChannels?: string;
  status?: string;
  owner?: string;
};

type ApiContentListResponse = {
  items: ApiContentCase[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

type CreateContentCaseResponse = {
  item: ApiContentCase;
};

type PublishContentCaseResponse = {
  item: ApiContentCase;
  task?: {
    id: string;
    status: string;
  };
};

type SubmitContentCaseForReviewResponse = {
  item: ApiContentCase;
  task: {
    id: string;
    status: string;
  };
};

type ScheduleContentCaseResponse = {
  item: ApiContentCase & {
    scheduledFor?: string;
    scheduledChannel?: string;
  };
  task: {
    id: string;
    status: string;
  };
};

export type DraftContentCaseInput = {
  transcript?: string;
  missingMaterials?: string;
};

type DraftContentCaseResponse = {
  item: ApiContentCase & DraftContentCaseInput;
  activity: {
    id: string;
  };
  task?: {
    id: string;
    status: string;
  };
};

export type ContentListRow = {
  id: string;
  coreIdea: string;
  detail: string;
  caseDate: string;
  status: string;
  owner: string;
};

export type ContentListViewModel = {
  rows: ContentListRow[];
  total: number;
  ideaTotal: number;
  reviewTotal: number;
};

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

function createContentPath(basePath: string, query: ContentListQuery = {}): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.contentType) {
    params.set("contentType", query.contentType);
  }

  if (query.owner) {
    params.set("owner", query.owner);
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function createContentExportPath(query: ContentListQuery = {}): string {
  return createContentPath("/api/content/export.csv", query);
}

export function createContentListViewModelFromApi(response: ApiContentListResponse): ContentListViewModel {
  const rows = response.items.map((contentCase) => ({
    id: contentCase.id,
    coreIdea: contentCase.coreIdea,
    detail: `${contentCase.contentType ?? "content"} - ${contentCase.recommendedChannels ?? "no channels"}`,
    caseDate: formatDate(contentCase.caseDate),
    status: contentCase.status ?? "idea",
    owner: contentCase.owner ?? "-"
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    ideaTotal: rows.filter((contentCase) => contentCase.status === "idea").length,
    reviewTotal: rows.filter((contentCase) => contentCase.status === "review").length
  };
}

export async function loadContentListViewModel(query?: ContentListQuery): Promise<ContentListViewModel> {
  const response = await fetch(createContentPath("/api/content", query));

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createContentListViewModelFromApi((await response.json()) as ApiContentListResponse);
}

export async function createContentCase(input: CreateContentCaseInput): Promise<CreateContentCaseResponse> {
  const now = new Date();
  const timestamp = now.toISOString().replace(/\D/g, "").slice(0, 14);
  const response = await fetch("/api/content", {
    body: JSON.stringify({
      id: `CASE-${timestamp}`,
      createdAt: now.toISOString(),
      caseDate: now.toISOString().slice(0, 10),
      sourceType: input.projectId ? "project_observation" : input.leadId ? "lead_observation" : "manual_note",
      projectId: input.projectId || undefined,
      leadId: input.leadId || undefined,
      contentType: input.contentType,
      coreIdea: input.coreIdea,
      languageSource: input.languageSource ?? "EN",
      recommendedChannels: input.recommendedChannels,
      transcript: input.transcript || undefined,
      missingMaterials: input.missingMaterials || undefined,
      status: "idea",
      owner: input.owner
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<CreateContentCaseResponse>;
}

export async function publishContentCase(id: string, channel: string): Promise<PublishContentCaseResponse> {
  const response = await fetch(`/api/content/${id}/publish`, {
    body: JSON.stringify({ channel }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<PublishContentCaseResponse>;
}

export async function submitContentCaseForReview(id: string): Promise<SubmitContentCaseForReviewResponse> {
  const response = await fetch(`/api/content/${id}/submit-review`, { method: "POST" });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<SubmitContentCaseForReviewResponse>;
}

export async function draftContentCase(id: string, input: DraftContentCaseInput): Promise<DraftContentCaseResponse> {
  const response = await fetch(`/api/content/${id}/draft`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<DraftContentCaseResponse>;
}

export async function scheduleContentCase(id: string, scheduledFor: string, channel: string): Promise<ScheduleContentCaseResponse> {
  const response = await fetch(`/api/content/${id}/schedule`, {
    body: JSON.stringify({ scheduledFor, channel }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<ScheduleContentCaseResponse>;
}
