import type { LeadRow } from "./sample-crm";

export const leadFilterOptions = ["All", "KP sent", "Needs info", "Manual price", "Won"] as const;
export type LeadFilter = (typeof leadFilterOptions)[number];

const filterStatus: Record<Exclude<LeadFilter, "All">, LeadRow["status"]> = {
  "KP sent": "KP sent",
  "Needs info": "Needs info",
  "Manual price": "Manual price",
  Won: "Converted"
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
