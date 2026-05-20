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

type ApiMessageTemplateItem = {
  id: string;
  name: string;
  playbookId: string;
  channel: string;
  language: string;
  subject: string;
  body: string;
  variables: string;
  status: string;
  safetyMode: string;
};

type ApiMessageTemplateListResponse = {
  items: ApiMessageTemplateItem[];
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

export type MessageTemplateRow = {
  id: string;
  label: string;
  meta: string;
  playbookId: string;
  channel: string;
  language: string;
  subject: string;
  body: string;
  variables: string[];
  status: string;
  safetyMode: string;
};

export type MessageTemplateLibraryViewModel = {
  rows: MessageTemplateRow[];
  total: number;
  activeTotal: number;
  draftTotal: number;
};

export type UpdateMessageTemplateInput = Partial<Pick<MessageTemplateRow, "subject" | "body" | "status">>;

type CreatePlaybookFromPromptResponse = {
  item: ApiPlaybookItem;
};

function splitWorkflowList(value: string): string[] {
  return value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
}

function fetchPlaybookError(response: Response): Error {
  return new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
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

export function createMessageTemplateLibraryViewModelFromApi(response: ApiMessageTemplateListResponse): MessageTemplateLibraryViewModel {
  const rows = response.items.map((item) => ({
    id: item.id,
    label: item.name,
    meta: `${item.language} - ${item.channel} - ${item.playbookId}`,
    playbookId: item.playbookId,
    channel: item.channel,
    language: item.language,
    subject: item.subject,
    body: item.body,
    variables: splitWorkflowList(item.variables.replaceAll(",", ";")),
    status: item.status,
    safetyMode: item.safetyMode
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    activeTotal: rows.filter((template) => template.status === "active").length,
    draftTotal: rows.filter((template) => template.status === "draft").length
  };
}

export async function loadPlaybookLibraryViewModel(): Promise<PlaybookLibraryViewModel> {
  const response = await fetch("/api/playbooks");

  if (!response.ok) {
    throw fetchPlaybookError(response);
  }

  return createPlaybookLibraryViewModelFromApi((await response.json()) as ApiPlaybookListResponse);
}

export async function createPlaybookFromPrompt(prompt: string): Promise<PlaybookLibraryRow> {
  const response = await fetch("/api/playbooks/from-prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });

  if (!response.ok) {
    throw fetchPlaybookError(response);
  }

  const body = (await response.json()) as CreatePlaybookFromPromptResponse;
  const row = createPlaybookLibraryViewModelFromApi({ items: [body.item] }).rows[0];

  if (!row) {
    throw new Error("CRM API response did not include a draft playbook");
  }

  return row;
}

export async function loadMessageTemplateLibraryViewModel(): Promise<MessageTemplateLibraryViewModel> {
  const response = await fetch("/api/message-templates");

  if (!response.ok) {
    throw fetchPlaybookError(response);
  }

  return createMessageTemplateLibraryViewModelFromApi((await response.json()) as ApiMessageTemplateListResponse);
}

export async function updateMessageTemplate(id: string, input: UpdateMessageTemplateInput): Promise<MessageTemplateRow> {
  const response = await fetch(`/api/message-templates/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw fetchPlaybookError(response);
  }

  const body = (await response.json()) as { item: ApiMessageTemplateItem };
  const row = createMessageTemplateLibraryViewModelFromApi({ items: [body.item] }).rows[0];

  if (!row) {
    throw new Error("CRM API response did not include an updated message template");
  }

  return row;
}
