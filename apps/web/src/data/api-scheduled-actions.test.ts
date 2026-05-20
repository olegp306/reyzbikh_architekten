import { afterEach, describe, expect, it, vi } from "vitest";
import { createScheduledActionViewModelFromApi, loadScheduledActionViewModel } from "./api-scheduled-actions";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("scheduled actions API view model", () => {
  it("maps scheduled action API items into review-first rows", () => {
    const viewModel = createScheduledActionViewModelFromApi({
      items: [
        {
          id: "SA-2026-001",
          createdAt: "2026-05-20T12:05:00.000Z",
          scheduledFor: "2026-05-26T08:30:00.000Z",
          leadId: "L-2026-014",
          clientId: "C-2026-009",
          actionType: "follow_up",
          channel: "email",
          title: "Review timber-informed follow-up",
          prompt: "Draft a German follow-up and wait for review.",
          status: "scheduled",
          safetyMode: "review_required",
          approvalRequired: true
        },
        {
          id: "SA-2026-002",
          createdAt: "2026-05-20T12:15:00.000Z",
          scheduledFor: "2026-05-30T09:00:00.000Z",
          leadId: "L-2026-014",
          clientId: "C-2026-009",
          actionType: "research_check",
          channel: "public_research",
          title: "Check for new public client signals",
          prompt: "Review provided public links after approval.",
          status: "draft",
          safetyMode: "review_required",
          approvalRequired: true
        }
      ],
      meta: { total: 3, limit: 2, offset: 0 }
    });

    expect(viewModel).toMatchObject({
      total: 3,
      scheduledTotal: 1,
      draftTotal: 1,
      reviewRequiredTotal: 2
    });
    expect(viewModel.rows[0]).toMatchObject({
      id: "SA-2026-001",
      title: "Review timber-informed follow-up",
      leadId: "L-2026-014",
      scheduleLabel: "26.05. 08:30",
      actionType: "follow_up",
      channel: "email",
      status: "scheduled",
      safetyLabel: "review_required - approval required"
    });
  });

  it("loads scheduled action rows from the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadScheduledActionViewModel();

    expect(fetchMock).toHaveBeenCalledWith("/api/scheduled-actions");
  });
});
