import type { LeadListQuery } from "./api-crm";
import type { LeadRow } from "./sample-crm";

export const leadFilterOptions = ["All", "New", "Needs info", "Manual price", "KP sent", "Won", "Lost"] as const;
export type LeadFilter = (typeof leadFilterOptions)[number];

export const leadSortOptions = ["Newest", "Client", "Status"] as const;
export type LeadSort = (typeof leadSortOptions)[number];

export const leadPageSizeOptions = [10, 25, 50] as const;
export type LeadPageSize = (typeof leadPageSizeOptions)[number];

type VisibleLeadRowsOptions = {
  applyLocalControls: boolean;
  filter: LeadFilter;
  searchText: string;
  sort: LeadSort;
};

type LeadListPagination = Pick<LeadListQuery, "limit" | "offset">;

type LeadPagination = {
  canNext: boolean;
  canPrevious: boolean;
  label: string;
  nextOffset: number;
  previousOffset: number;
};

const filterStatus: Record<Exclude<LeadFilter, "All">, LeadRow["status"]> = {
  New: "New",
  "KP sent": "KP sent",
  "Needs info": "Needs info",
  "Manual price": "Manual price",
  Won: "Converted",
  Lost: "Lost"
};

const apiFilterStatus: Record<Exclude<LeadFilter, "All">, string> = {
  New: "new",
  "Needs info": "needs_info",
  "Manual price": "kp_manual",
  "KP sent": "kp_sent",
  Won: "won",
  Lost: "lost"
};

const apiSort: Record<LeadSort, "newest" | "client" | "status"> = {
  Newest: "newest",
  Client: "client",
  Status: "status"
};

export function leadFilterToApiStatus(filter: LeadFilter): string | undefined {
  return filter === "All" ? undefined : apiFilterStatus[filter];
}

export function leadSortToApiSort(sort: LeadSort): "newest" | "client" | "status" {
  return apiSort[sort];
}

export function createLeadListQuery(
  searchText: string,
  filter: LeadFilter,
  sort: LeadSort,
  pagination: LeadListPagination = {}
): LeadListQuery {
  const search = searchText.trim();
  const status = leadFilterToApiStatus(filter);

  return {
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    sort: leadSortToApiSort(sort),
    ...(pagination.limit !== undefined ? { limit: pagination.limit } : {}),
    ...(pagination.offset !== undefined ? { offset: pagination.offset } : {})
  };
}

export function createLeadPagination(total: number, limit: number, offset: number): LeadPagination {
  const pageSize = Math.max(1, limit);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageCount, Math.floor(offset / pageSize) + 1);
  const previousOffset = Math.max(0, offset - pageSize);
  const nextOffset = Math.min((pageCount - 1) * pageSize, offset + pageSize);

  return {
    canNext: currentPage < pageCount,
    canPrevious: offset > 0,
    label: `Page ${currentPage} of ${pageCount}`,
    nextOffset,
    previousOffset
  };
}

export function hasActiveLeadControls(searchText: string, filter: LeadFilter, sort: LeadSort, pageSize: LeadPageSize, offset = 0): boolean {
  return searchText.trim() !== "" || filter !== "All" || sort !== "Newest" || pageSize !== 25 || offset > 0;
}

export function filterLeadRows(rows: LeadRow[], filter: LeadFilter): LeadRow[] {
  if (filter === "All") {
    return rows;
  }

  return rows.filter((row) => row.status === filterStatus[filter]);
}

export function searchLeadRows(rows: LeadRow[], searchText: string): LeadRow[] {
  const query = searchText.trim().toLocaleLowerCase();

  if (!query) {
    return rows;
  }

  return rows.filter((row) =>
    [row.id, row.client, row.request].some((value) => value.toLocaleLowerCase().includes(query))
  );
}

export function sortLeadRows(rows: LeadRow[], sort: LeadSort): LeadRow[] {
  return [...rows].sort((left, right) => {
    if (sort === "Client") {
      return left.client.localeCompare(right.client);
    }

    if (sort === "Status") {
      return left.status.localeCompare(right.status);
    }

    return right.id.localeCompare(left.id);
  });
}

export function createVisibleLeadRows(rows: LeadRow[], selectedLeadId: string, options: VisibleLeadRowsOptions): LeadRow[] {
  if (!options.applyLocalControls) {
    return markSelectedLeadRows(rows, selectedLeadId);
  }

  const filteredRows = filterLeadRows(rows, options.filter);
  const searchedRows = searchLeadRows(filteredRows, options.searchText);
  return markSelectedLeadRows(sortLeadRows(searchedRows, options.sort), selectedLeadId);
}

export function createLeadTableSummary(totalRows: number, visibleRows: number, offset?: number): string {
  if (totalRows === 0) {
    return "No leads found";
  }

  const label = totalRows === 1 ? "lead" : "leads";

  if (offset !== undefined && totalRows > 0 && visibleRows > 0) {
    const firstRow = offset + 1;
    const lastRow = Math.min(totalRows, offset + visibleRows);
    return `Showing ${firstRow}-${lastRow} of ${totalRows} ${label}`;
  }

  return `Showing ${visibleRows} of ${totalRows} ${label}`;
}

export function markSelectedLeadRows(rows: LeadRow[], selectedLeadId: string): LeadRow[] {
  return rows.map((row) => ({
    ...row,
    selected: row.id === selectedLeadId
  }));
}
