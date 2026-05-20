type ApiFeedbackItem = {
  id: string;
  createdAt: string;
  source: string;
  userName: string;
  userContact?: string;
  appSection: string;
  entityType?: string;
  entityId?: string;
  rawText: string;
  summary: string;
  requestType: string;
  priority: string;
  status: string;
  lastUserActions: string;
  relatedFeedbackIds: string;
};

type ApiFeedbackListResponse = {
  items: ApiFeedbackItem[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type FeedbackCreateInput = {
  appSection: string;
  rawText: string;
  summary: string;
  lastUserActions: string;
  userName: string;
  userContact?: string;
  entityType?: string;
  entityId?: string;
  source?: string;
  requestType?: string;
  priority?: string;
  status?: string;
};

export type FeedbackInboxRow = {
  id: string;
  title: string;
  detail: string;
  source: string;
  requestType: string;
  priority: string;
  status: string;
  createdDate: string;
  context: string;
};

export type FeedbackInboxViewModel = {
  rows: FeedbackInboxRow[];
  total: number;
  newTotal: number;
  plannedTotal: number;
};

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function createFeedbackId(): string {
  return `FB-${new Date().getUTCFullYear()}-${String(Math.floor(Math.random() * 900 + 100)).padStart(3, "0")}`;
}

export function createFeedbackInboxViewModelFromApi(response: ApiFeedbackListResponse): FeedbackInboxViewModel {
  const rows = response.items.map((item) => ({
    id: item.id,
    title: item.summary,
    detail: `${item.appSection} - ${item.userName}`,
    source: item.source,
    requestType: item.requestType,
    priority: item.priority,
    status: item.status,
    createdDate: formatDate(item.createdAt),
    context: item.lastUserActions
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    newTotal: rows.filter((item) => item.status === "new").length,
    plannedTotal: rows.filter((item) => item.status === "planned").length
  };
}

export async function loadFeedbackInboxViewModel(): Promise<FeedbackInboxViewModel> {
  const response = await fetch("/api/feedback-items");

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createFeedbackInboxViewModelFromApi((await response.json()) as ApiFeedbackListResponse);
}

export async function createFeedback(input: FeedbackCreateInput): Promise<ApiFeedbackItem> {
  const body: ApiFeedbackItem = {
    id: createFeedbackId(),
    createdAt: new Date().toISOString(),
    source: input.source ?? "in_app",
    userName: input.userName,
    userContact: input.userContact,
    appSection: input.appSection,
    entityType: input.entityType,
    entityId: input.entityId,
    rawText: input.rawText,
    summary: input.summary,
    requestType: input.requestType ?? "feature",
    priority: input.priority ?? "medium",
    status: input.status ?? "new",
    lastUserActions: input.lastUserActions,
    relatedFeedbackIds: ""
  };
  const response = await fetch("/api/feedback-items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  const result = (await response.json()) as { item: ApiFeedbackItem };
  return result.item;
}
