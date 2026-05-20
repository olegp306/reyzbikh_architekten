export type DocumentListQuery = {
  documentStatus?: string;
  documentType?: string;
  leadId?: string;
};

type ApiDocument = {
  id: string;
  title: string;
  documentDate?: string;
  documentType?: string;
  documentStatus?: string;
  leadId?: string;
  projectId?: string;
  owner?: string;
  amountNetEur?: number;
};

type ApiDocumentListResponse = {
  items: ApiDocument[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type DocumentListRow = {
  id: string;
  title: string;
  detail: string;
  documentDate: string;
  status: string;
  owner: string;
  amount: string;
};

export type DocumentListViewModel = {
  rows: DocumentListRow[];
  total: number;
  sentTotal: number;
  draftTotal: number;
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

function relatedEntityLabel(document: ApiDocument): string {
  return document.leadId ?? document.projectId ?? "unlinked";
}

function createDocumentPath(basePath: string, query: DocumentListQuery = {}): string {
  const params = new URLSearchParams();

  if (query.documentStatus) {
    params.set("documentStatus", query.documentStatus);
  }

  if (query.documentType) {
    params.set("documentType", query.documentType);
  }

  if (query.leadId) {
    params.set("leadId", query.leadId);
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function createDocumentExportPath(query: DocumentListQuery = {}): string {
  return createDocumentPath("/api/documents/export.csv", query);
}

export function createDocumentListViewModelFromApi(response: ApiDocumentListResponse): DocumentListViewModel {
  const rows = response.items.map((document) => ({
    id: document.id,
    title: document.title,
    detail: `${document.documentType ?? "document"} - ${relatedEntityLabel(document)}`,
    documentDate: formatDate(document.documentDate),
    status: document.documentStatus ?? "draft",
    owner: document.owner ?? "-",
    amount: document.amountNetEur ? `${document.amountNetEur} EUR` : "-"
  }));

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    sentTotal: rows.filter((document) => document.status === "sent").length,
    draftTotal: rows.filter((document) => document.status === "draft").length
  };
}

export async function loadDocumentListViewModel(query?: DocumentListQuery): Promise<DocumentListViewModel> {
  const response = await fetch(createDocumentPath("/api/documents", query));

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createDocumentListViewModelFromApi((await response.json()) as ApiDocumentListResponse);
}
