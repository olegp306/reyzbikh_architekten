import type { LeadRow } from "./sample-crm";

export const leadFilterOptions = ["All", "New", "Needs info", "Manual price", "KP sent", "Won", "Lost"] as const;
export type LeadFilter = (typeof leadFilterOptions)[number];

export const leadSortOptions = ["Newest", "Client", "Status"] as const;
export type LeadSort = (typeof leadSortOptions)[number];

const filterStatus: Record<Exclude<LeadFilter, "All">, LeadRow["status"]> = {
  New: "New",
  "KP sent": "KP sent",
  "Needs info": "Needs info",
  "Manual price": "Manual price",
  Won: "Converted",
  Lost: "Lost"
};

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

export function createLeadTableSummary(totalRows: number, visibleRows: number): string {
  const label = totalRows === 1 ? "lead" : "leads";
  return `Showing ${visibleRows} of ${totalRows} ${label}`;
}

export function markSelectedLeadRows(rows: LeadRow[], selectedLeadId: string): LeadRow[] {
  return rows.map((row) => ({
    ...row,
    selected: row.id === selectedLeadId
  }));
}
