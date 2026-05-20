import { describe, expect, it } from "vitest";
import { syncStateLabel } from "./sync-state";

describe("sync state", () => {
  it("labels CRM API sync states", () => {
    expect(syncStateLabel("loading")).toBe("Loading API");
    expect(syncStateLabel("loaded")).toBe("API synced");
    expect(syncStateLabel("error")).toBe("Fallback data");
  });
});
