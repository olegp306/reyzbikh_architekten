import { describe, expect, it } from "vitest";
import { createLeadLoadingLabel, createRequestSequencer, leadSearchDebounceMs, loadingLeadRowsLabel } from "./request-state";

describe("request state", () => {
  it("uses the approved lead search debounce delay", () => {
    expect(leadSearchDebounceMs).toBe(300);
  });

  it("tracks only the latest request sequence", () => {
    const sequencer = createRequestSequencer();
    const first = sequencer.next();
    const second = sequencer.next();

    expect(sequencer.isLatest(first)).toBe(false);
    expect(sequencer.isLatest(second)).toBe(true);
  });

  it("labels loading lead rows", () => {
    expect(loadingLeadRowsLabel).toBe("Updating leads...");
  });

  it("shows a loading label only while lead rows are updating", () => {
    expect(createLeadLoadingLabel(true)).toBe("Updating leads...");
    expect(createLeadLoadingLabel(false)).toBe("");
  });
});
