import { describe, expect, it } from "vitest";
import { createSupportContext, supportPlaceholders } from "./support-widget";

describe("support widget helpers", () => {
  it("builds screen context for support and product feedback", () => {
    expect(
      createSupportContext({
        activeNavigation: "Leads",
        selectedEntityId: "L-2026-014",
        searchText: "mueller",
        filter: "KP sent",
        sort: "Newest"
      })
    ).toBe("Section: Leads; Selected: L-2026-014; Search: mueller; Filter: KP sent; Sort: Newest");
  });

  it("omits empty context parts", () => {
    expect(
      createSupportContext({
        activeNavigation: "Tasks",
        selectedEntityId: "",
        searchText: "",
        filter: "All",
        sort: "dueDate"
      })
    ).toBe("Section: Tasks; Filter: All; Sort: dueDate");
  });

  it("offers support, bug, and feature prompts", () => {
    expect(supportPlaceholders).toEqual(
      expect.arrayContaining([
        expect.stringContaining("not working"),
        expect.stringContaining("new feature"),
        expect.stringContaining("confusing")
      ])
    );
  });
});
