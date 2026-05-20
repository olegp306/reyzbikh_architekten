import { describe, expect, it } from "vitest";
import { formatCrmId, nextSequenceNumber } from "./id";

describe("formatCrmId", () => {
  it("formats CRM ids with prefix, year, and three digit sequence", () => {
    expect(formatCrmId("L", 2026, 14)).toBe("L-2026-014");
    expect(formatCrmId("TASK", 2026, 2)).toBe("TASK-2026-002");
  });

  it("increments from the largest sequence for the same prefix and year", () => {
    expect(nextSequenceNumber(["L-2026-001", "L-2026-014", "L-2025-099"], "L", 2026)).toBe(15);
  });
});
