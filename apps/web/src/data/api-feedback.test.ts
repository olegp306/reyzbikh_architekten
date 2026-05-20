import { afterEach, describe, expect, it, vi } from "vitest";
import { createFeedback, createFeedbackInboxViewModelFromApi, loadFeedbackInboxViewModel } from "./api-feedback";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("feedback API view model", () => {
  it("maps feedback API items into inbox rows", () => {
    const viewModel = createFeedbackInboxViewModelFromApi({
      items: [
        {
          id: "FB-2026-001",
          createdAt: "2026-05-20T10:30:00.000Z",
          source: "in_app",
          userName: "Katya",
          appSection: "Leads",
          rawText: "Language should be visible near status.",
          summary: "Show client language on lead detail.",
          requestType: "ux_pain",
          priority: "high",
          status: "new",
          lastUserActions: "Opened Leads and selected L-2026-014.",
          relatedFeedbackIds: ""
        }
      ],
      meta: { total: 2, limit: 1, offset: 0 }
    });

    expect(viewModel).toMatchObject({
      total: 2,
      newTotal: 1,
      plannedTotal: 0,
      rows: [
        {
          id: "FB-2026-001",
          title: "Show client language on lead detail.",
          detail: "Leads - Katya",
          source: "in_app",
          requestType: "ux_pain",
          priority: "high",
          status: "new",
          createdDate: "20.05",
          context: "Opened Leads and selected L-2026-014."
        }
      ]
    });
  });

  it("loads feedback inbox rows from the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadFeedbackInboxViewModel();

    expect(fetchMock).toHaveBeenCalledWith("/api/feedback-items");
  });

  it("posts new feedback with screen context", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "FB-2026-900",
          appSection: "Price Table",
          requestType: "feature"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await createFeedback({
      appSection: "Price Table",
      rawText: "Export selected price row to KP.",
      summary: "Export selected price row to KP.",
      lastUserActions: "Viewed Price Table.",
      userName: "Katya"
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/feedback-items",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.stringContaining("\"appSection\":\"Price Table\"")
      })
    );
  });
});
