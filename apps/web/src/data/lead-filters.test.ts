import { describe, expect, it } from "vitest";
import type { LeadRow } from "./sample-crm";
import { filterLeadRows, leadFilterOptions, searchLeadRows } from "./lead-filters";

const rows: LeadRow[] = [
  {
    id: "L-1",
    client: "A",
    meta: "",
    request: "",
    bgf: "-",
    status: "KP sent",
    statusTone: "sent",
    nextTask: "",
    nextTaskDate: "",
    owner: "Katya"
  },
  {
    id: "L-2",
    client: "B",
    meta: "",
    request: "",
    bgf: "-",
    status: "Manual price",
    statusTone: "hot",
    nextTask: "",
    nextTaskDate: "",
    owner: "Katya"
  },
  {
    id: "L-3",
    client: "C",
    meta: "",
    request: "",
    bgf: "-",
    status: "Converted",
    statusTone: "project",
    nextTask: "",
    nextTaskDate: "",
    owner: "Katya"
  }
];

describe("lead filters", () => {
  it("keeps all rows for the All filter", () => {
    expect(filterLeadRows(rows, "All").map((lead) => lead.id)).toEqual(["L-1", "L-2", "L-3"]);
  });

  it("filters rows by visible status labels", () => {
    expect(filterLeadRows(rows, "Manual price").map((lead) => lead.id)).toEqual(["L-2"]);
  });

  it("treats Won as converted leads", () => {
    expect(filterLeadRows(rows, "Won").map((lead) => lead.id)).toEqual(["L-3"]);
  });

  it("exposes the approved filter order", () => {
    expect(leadFilterOptions).toEqual(["All", "KP sent", "Needs info", "Manual price", "Won"]);
  });

  it("searches by id, client, and request text without case sensitivity", () => {
    const searchableRows: LeadRow[] = [
      { ...rows[0]!, id: "L-2026-014", client: "Fam. Mueller", request: "EFH standard" },
      { ...rows[1]!, id: "L-2026-015", client: "Hausbauhaus GmbH", request: "Bautraeger MFH" },
      { ...rows[2]!, id: "L-2026-016", client: "Fam. Ivanov", request: "EFH Bauvoranfrage" }
    ];

    expect(searchLeadRows(searchableRows, "mueller").map((lead) => lead.id)).toEqual(["L-2026-014"]);
    expect(searchLeadRows(searchableRows, "015").map((lead) => lead.id)).toEqual(["L-2026-015"]);
    expect(searchLeadRows(searchableRows, "bauvoranfrage").map((lead) => lead.id)).toEqual(["L-2026-016"]);
  });

  it("keeps all rows for blank search text", () => {
    expect(searchLeadRows(rows, "   ").map((lead) => lead.id)).toEqual(["L-1", "L-2", "L-3"]);
  });
});
