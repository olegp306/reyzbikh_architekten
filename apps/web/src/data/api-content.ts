export type ContentListQuery = {
  status?: string;
  contentType?: string;
  owner?: string;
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
