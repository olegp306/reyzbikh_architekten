type ApiScheduledActionItem = {
  id: string;
  createdAt: string;
  scheduledFor: string;
  leadId: string;
  clientId: string;
  actionType: string;
  channel: string;
  title: string;
  prompt: string;
  status: string;
  safetyMode: string;
  approvalRequired: boolean;
};

type ApiScheduledActionListResponse = {
  items: ApiScheduledActionItem[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type ScheduledActionRow = {
  id: string;
  title: string;
  leadId: string;
  clientId: string;
  scheduleLabel: string;
  actionType: string;
  channel: string;
  prompt: string;
  status: string;
  safetyMode: string;
  safetyLabel: string;
};

export type ScheduledActionViewModel = {
  rows: ScheduledActionRow[];
  total: number;
  scheduledTotal: number;
  draftTotal: number;
  reviewRequiredTotal: number;
};

function formatSchedule(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${String(date.getUTCDate()).padStart(2, "0")}.${String(date.getUTCMonth() + 1).padStart(2, "0")}. ${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
}

function fetchScheduledActionError(response: Response): Error {
  return new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
}

export function createScheduledActionViewModelFromApi(response: ApiScheduledActionListResponse): ScheduledActionViewModel {
  const rows = response.items.map((item) => ({
    id: item.id,
    title: item.title,
    leadId: item.leadId,
    clientId: item.clientId,
    scheduleLabel: formatSchedule(item.scheduledFor),
    actionType: item.actionType,
    channel: item.channel,
    prompt: item.prompt,
    status: item.status,
    safetyMode: item.safetyMode,
    safetyLabel: item.approvalRequired ? `${item.safetyMode} - approval required` : item.safetyMode
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    scheduledTotal: rows.filter((item) => item.status === "scheduled").length,
    draftTotal: rows.filter((item) => item.status === "draft").length,
    reviewRequiredTotal: response.items.filter((item) => item.approvalRequired || item.safetyMode === "review_required").length
  };
}

export async function loadScheduledActionViewModel(): Promise<ScheduledActionViewModel> {
  const response = await fetch("/api/scheduled-actions");

  if (!response.ok) {
    throw fetchScheduledActionError(response);
  }

  return createScheduledActionViewModelFromApi((await response.json()) as ApiScheduledActionListResponse);
}
