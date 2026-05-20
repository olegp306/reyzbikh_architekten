import { describe, expect, it } from "vitest";
import type { LeadRow } from "./sample-crm";
import {
  createLeadListQuery,
  createLeadPagination,
  createLeadTableSummary,
  createVisibleLeadRows,
  filterLeadRows,
  hasActiveLeadControls,
  leadFilterToApiStatus,
  leadFilterOptions,
  leadPageSizeOptions,
  leadSortToApiSort,
  leadSortOptions,
  markSelectedLeadRows,
  searchLeadRows,
  sortLeadRows
} from "./lead-filters";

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
  },
  {
    id: "L-4",
    client: "D",
    meta: "",
    request: "",
    bgf: "-",
    status: "New",
    statusTone: "active",
    nextTask: "",
    nextTaskDate: "",
    owner: "Katya"
  },
  {
    id: "L-5",
    client: "E",
    meta: "",
    request: "",
    bgf: "-",
    status: "Lost",
    statusTone: "lost",
    nextTask: "",
    nextTaskDate: "",
    owner: "Katya"
  }
];

describe("lead filters", () => {
  it("keeps all rows for the All filter", () => {
    expect(filterLeadRows(rows, "All").map((lead) => lead.id)).toEqual(["L-1", "L-2", "L-3", "L-4", "L-5"]);
  });

  it("filters rows by visible status labels", () => {
    expect(filterLeadRows(rows, "Manual price").map((lead) => lead.id)).toEqual(["L-2"]);
  });

  it("treats Won as converted leads", () => {
    expect(filterLeadRows(rows, "Won").map((lead) => lead.id)).toEqual(["L-3"]);
  });

  it("filters new and lost rows by visible status labels", () => {
    expect(filterLeadRows(rows, "New").map((lead) => lead.id)).toEqual(["L-4"]);
    expect(filterLeadRows(rows, "Lost").map((lead) => lead.id)).toEqual(["L-5"]);
  });

  it("exposes the approved filter order", () => {
    expect(leadFilterOptions).toEqual(["All", "New", "Needs info", "Manual price", "KP sent", "Won", "Lost"]);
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
    expect(searchLeadRows(rows, "   ").map((lead) => lead.id)).toEqual(["L-1", "L-2", "L-3", "L-4", "L-5"]);
  });

  it("exposes the approved sort order", () => {
    expect(leadSortOptions).toEqual(["Newest", "Client", "Status"]);
  });

  it("exposes the approved lead page sizes", () => {
    expect(leadPageSizeOptions).toEqual([10, 25, 50]);
  });

  it("maps visible filters to API status parameters", () => {
    expect(leadFilterToApiStatus("All")).toBeUndefined();
    expect(leadFilterToApiStatus("New")).toBe("new");
    expect(leadFilterToApiStatus("Needs info")).toBe("needs_info");
    expect(leadFilterToApiStatus("Manual price")).toBe("kp_manual");
    expect(leadFilterToApiStatus("KP sent")).toBe("kp_sent");
    expect(leadFilterToApiStatus("Won")).toBe("won");
    expect(leadFilterToApiStatus("Lost")).toBe("lost");
  });

  it("maps visible sort labels to API sort parameters", () => {
    expect(leadSortToApiSort("Newest")).toBe("newest");
    expect(leadSortToApiSort("Client")).toBe("client");
    expect(leadSortToApiSort("Status")).toBe("status");
  });

  it("builds lead list query parameters from table controls", () => {
    expect(createLeadListQuery(" ivanov ", "Needs info", "Client")).toEqual({
      search: "ivanov",
      status: "needs_info",
      sort: "client"
    });
  });

  it("omits blank search and all-status query parameters", () => {
    expect(createLeadListQuery("   ", "All", "Newest")).toEqual({
      sort: "newest"
    });
  });

  it("adds pagination parameters to lead list queries", () => {
    expect(createLeadListQuery("", "All", "Newest", { limit: 25, offset: 50 })).toEqual({
      sort: "newest",
      limit: 25,
      offset: 50
    });
  });

  it("detects active lead table controls", () => {
    expect(hasActiveLeadControls("", "All", "Newest", 25)).toBe(false);
    expect(hasActiveLeadControls("ivanov", "All", "Newest", 25)).toBe(true);
    expect(hasActiveLeadControls("", "Needs info", "Newest", 25)).toBe(true);
    expect(hasActiveLeadControls("", "All", "Client", 25)).toBe(true);
    expect(hasActiveLeadControls("", "All", "Newest", 10)).toBe(true);
    expect(hasActiveLeadControls("", "All", "Newest", 25, 25)).toBe(true);
  });

  it("describes the current lead page", () => {
    expect(createLeadPagination(52, 25, 25)).toEqual({
      canNext: true,
      canPrevious: true,
      label: "Page 2 of 3",
      nextOffset: 50,
      previousOffset: 0
    });
  });

  it("disables lead pagination at the result edges", () => {
    expect(createLeadPagination(3, 25, 0)).toEqual({
      canNext: false,
      canPrevious: false,
      label: "Page 1 of 1",
      nextOffset: 0,
      previousOffset: 0
    });
  });

  it("sorts rows by newest lead id first", () => {
    const unsortedRows: LeadRow[] = [
      { ...rows[0]!, id: "L-2026-014" },
      { ...rows[1]!, id: "L-2026-016" },
      { ...rows[2]!, id: "L-2026-015" }
    ];

    expect(sortLeadRows(unsortedRows, "Newest").map((lead) => lead.id)).toEqual(["L-2026-016", "L-2026-015", "L-2026-014"]);
  });

  it("sorts rows by client name", () => {
    const unsortedRows: LeadRow[] = [
      { ...rows[0]!, client: "Zephyr GmbH" },
      { ...rows[1]!, client: "Alpha Bau" },
      { ...rows[2]!, client: "Mitte Haus" }
    ];

    expect(sortLeadRows(unsortedRows, "Client").map((lead) => lead.client)).toEqual(["Alpha Bau", "Mitte Haus", "Zephyr GmbH"]);
  });

  it("keeps API-provided lead rows as-is when local controls are disabled", () => {
    const apiRows: LeadRow[] = [
      { ...rows[0]!, id: "L-2026-014", client: "Fam. Mueller", request: "EFH standard" },
      { ...rows[1]!, id: "L-2026-016", client: "Fam. Ivanov", request: "EFH Bauvoranfrage" }
    ];

    expect(
      createVisibleLeadRows(apiRows, "L-2026-016", {
        applyLocalControls: false,
        filter: "Needs info",
        searchText: "missing",
        sort: "Client"
      }).map((lead) => ({ id: lead.id, selected: lead.selected }))
    ).toEqual([
      { id: "L-2026-014", selected: false },
      { id: "L-2026-016", selected: true }
    ]);
  });

  it("applies local controls for fallback lead rows", () => {
    const fallbackRows: LeadRow[] = [
      { ...rows[0]!, id: "L-2026-014", client: "Fam. Mueller", request: "EFH standard" },
      { ...rows[3]!, id: "L-2026-016", client: "Fam. Ivanov", request: "EFH Bauvoranfrage" }
    ];

    expect(
      createVisibleLeadRows(fallbackRows, "L-2026-016", {
        applyLocalControls: true,
        filter: "New",
        searchText: "ivanov",
        sort: "Newest"
      }).map((lead) => ({ id: lead.id, selected: lead.selected }))
    ).toEqual([{ id: "L-2026-016", selected: true }]);
  });

  it("summarizes visible lead rows against the full table", () => {
    expect(createLeadTableSummary(3, 1)).toBe("Showing 1 of 3 leads");
  });

  it("summarizes the current paged lead range", () => {
    expect(createLeadTableSummary(52, 10, 25)).toBe("Showing 26-35 of 52 leads");
  });

  it("summarizes empty lead results", () => {
    expect(createLeadTableSummary(0, 0, 0)).toBe("No leads found");
  });

  it("uses a singular label for one total lead", () => {
    expect(createLeadTableSummary(1, 1)).toBe("Showing 1 of 1 lead");
  });

  it("marks only the requested lead row as selected", () => {
    const rowsWithStaleSelection: LeadRow[] = [
      { ...rows[0]!, selected: true },
      { ...rows[1]!, selected: false },
      { ...rows[2]! }
    ];

    expect(markSelectedLeadRows(rowsWithStaleSelection, "L-2").map((lead) => lead.selected)).toEqual([false, true, false]);
  });

  it("does not mutate the source rows when marking selection", () => {
    const rowsWithStaleSelection: LeadRow[] = [{ ...rows[0]!, selected: true }, { ...rows[1]! }];

    markSelectedLeadRows(rowsWithStaleSelection, "L-2");

    expect(rowsWithStaleSelection.map((lead) => lead.selected)).toEqual([true, undefined]);
  });
});
