import { describe, expect, it } from "vitest";
import { createLeadDetailTabCounts, filterLeadDetailEvents, leadDetailTabs } from "./lead-detail-tabs";
import type { LeadEvent } from "./sample-crm";

const events: LeadEvent[] = [
  { type: "activity", title: "Called client", description: "Call summary" },
  { type: "task", title: "Task: Follow up", description: "Due tomorrow" },
  { type: "document", title: "Document: KP", description: "Status: sent" },
  { type: "project", title: "Project: Draft", description: "Status: draft" }
];

describe("lead detail tabs", () => {
  it("exposes the supported detail tabs", () => {
    expect(leadDetailTabs).toEqual(["Activities", "Tasks", "Documents"]);
  });

  it("filters lead detail events by tab", () => {
    expect(filterLeadDetailEvents(events, "Activities").map((event) => event.title)).toEqual(["Called client"]);
    expect(filterLeadDetailEvents(events, "Tasks").map((event) => event.title)).toEqual(["Task: Follow up"]);
    expect(filterLeadDetailEvents(events, "Documents").map((event) => event.title)).toEqual(["Document: KP"]);
  });

  it("counts events for each detail tab", () => {
    expect(createLeadDetailTabCounts(events)).toEqual({
      Activities: 1,
      Tasks: 1,
      Documents: 1
    });
  });
});
