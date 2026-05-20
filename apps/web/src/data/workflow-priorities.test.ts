import { describe, expect, it } from "vitest";
import { getNavigationSubtitle, implementationPriorities } from "./workflow-priorities";

describe("workflow priorities", () => {
  it("uses English workflow subtitles for L01-L04 focused screens", () => {
    expect(getNavigationSubtitle("Leads")).toBe("L01 intake, pricing, KP, follow-up, and conversion into project work.");
    expect(getNavigationSubtitle("Cold Targets")).toBe("L02 outreach cadence, response logging, and conversion readiness.");
    expect(getNavigationSubtitle("Projects")).toBe("L03 workspace setup, project links, team roles, and readiness checklist.");
    expect(getNavigationSubtitle("Content")).toBe("L04 content cases from idea and transcript through review, schedule, and publication.");
  });

  it("keeps visual L01-L04 polish ahead of wider product ideas", () => {
    expect(implementationPriorities.map((priority) => priority.id)).toEqual([
      "visual-l01-l04",
      "workflow-actions-l01-l04",
      "integrations-ai"
    ]);
  });
});
