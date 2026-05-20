export type TaskQueueQuery = {
  status?: string;
  dueDate?: string;
  owner?: string;
  sort?: "dueDate" | "priority";
};

type ApiTask = {
  id: string;
  title: string;
  description: string;
  dueDate?: string;
  owner?: string;
  taskType?: string;
  priority?: string;
  status?: string;
  leadId?: string;
  projectId?: string;
  targetId?: string;
};

type ApiTaskListResponse = {
  items: ApiTask[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type TaskQueueRow = {
  id: string;
  title: string;
  detail: string;
  dueDate: string;
  owner: string;
  priority: string;
  status: string;
};

export type TaskQueueViewModel = {
  rows: TaskQueueRow[];
  total: number;
  openTotal: number;
  urgentTotal: number;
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

function formatTaskType(value?: string): string {
  return value ? value.replaceAll("_", " ") : "task";
}

function relatedEntityLabel(task: ApiTask): string {
  return task.leadId ?? task.projectId ?? task.targetId ?? "unlinked";
}

function createTaskPath(basePath: string, query: TaskQueueQuery = {}): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.dueDate) {
    params.set("dueDate", query.dueDate);
  }

  if (query.owner) {
    params.set("owner", query.owner);
  }

  if (query.sort) {
    params.set("sort", query.sort);
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function createTaskExportPath(query: TaskQueueQuery = {}): string {
  return createTaskPath("/api/tasks/export.csv", query);
}

export function createTaskQueueViewModelFromApi(response: ApiTaskListResponse): TaskQueueViewModel {
  const rows = response.items.map((task) => ({
    id: task.id,
    title: task.title,
    detail: `${formatTaskType(task.taskType)} - ${relatedEntityLabel(task)}`,
    dueDate: formatDate(task.dueDate),
    owner: task.owner ?? "-",
    priority: task.priority ?? "medium",
    status: task.status ?? "open"
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    openTotal: rows.filter((task) => task.status === "open").length,
    urgentTotal: rows.filter((task) => task.priority === "urgent").length
  };
}

export async function loadTaskQueueViewModel(query?: TaskQueueQuery): Promise<TaskQueueViewModel> {
  const response = await fetch(createTaskPath("/api/tasks", query));

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createTaskQueueViewModelFromApi((await response.json()) as ApiTaskListResponse);
}
