import { afterEach, describe, expect, it, vi } from "vitest";
import { createTaskQueueViewModelFromApi, loadTaskQueueViewModel } from "./api-tasks";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API task queue view model", () => {
  it("maps API tasks into queue rows", () => {
    const viewModel = createTaskQueueViewModelFromApi({
      items: [
        {
          id: "TASK-2026-001",
          dueDate: "2026-05-20",
          owner: "Katya",
          taskType: "follow_up",
          priority: "high",
          title: "Follow up Fam. Mueller",
          description: "Check whether they want to proceed after KP.",
          status: "open",
          leadId: "L-2026-014"
        }
      ],
      meta: { total: 1, limit: 25, offset: 0 }
    });

    expect(viewModel.rows).toEqual([
      {
        id: "TASK-2026-001",
        title: "Follow up Fam. Mueller",
        detail: "follow up В· L-2026-014",
        dueDate: "20.05",
        owner: "Katya",
        priority: "high",
        status: "open"
      }
    ]);
    expect(viewModel.total).toBe(1);
  });

  it("loads open tasks from the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 25, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadTaskQueueViewModel({ status: "open", dueDate: "2026-05-20" });

    expect(fetchMock).toHaveBeenCalledWith("/api/tasks?status=open&dueDate=2026-05-20");
  });
});
