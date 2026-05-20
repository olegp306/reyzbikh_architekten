import { describe, expect, it } from "vitest";
import { dashboardMetrics, leadRows } from "./sample-crm";

describe("sample CRM view model", () => {
  it("contains the approved KPI labels", () => {
    expect(dashboardMetrics.map((metric) => metric.label)).toEqual([
      "Hot leads",
      "Follow-up today",
      "Projects active",
      "Cold cadence",
      "Open tasks"
    ]);
  });

  it("marks the selected lead used by the detail panel", () => {
    expect(leadRows.find((lead) => lead.selected)?.id).toBe("L-2026-014");
  });
});
