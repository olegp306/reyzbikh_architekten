import { afterEach, describe, expect, it, vi } from "vitest";
import { createTaskExportPath, createTaskQueueViewModelFromApi, loadTaskQueueViewModel } from "./api-tasks";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API task queue view model", () => {
  it("maps API tasks into queue rows and totals", () => {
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
        },
        {
          id: "TASK-2026-002",
          dueDate: "2026-05-21",
          owner: "Oleg",
          taskType: "manual_review",
          priority: "urgent",
          title: "Review urgent request",
          description: "Review urgent request.",
          status: "open",
          projectId: "P-2026-004"
        }
      ],
      meta: { total: 2, limit: 25, offset: 0 }
    });

    expect(viewModel.rows).toEqual([
      {
        id: "TASK-2026-001",
        title: "Follow up Fam. Mueller",
        detail: "follow up - L-2026-014",
        dueDate: "20.05",
        owner: "Katya",
        priority: "high",
        status: "open"
      },
      {
        id: "TASK-2026-002",
        title: "Review urgent request",
        detail: "manual review - P-2026-004",
        dueDate: "21.05",
        owner: "Oleg",
        priority: "urgent",
        status: "open"
      }
    ]);
    expect(viewModel.total).toBe(2);
    expect(viewModel.openTotal).toBe(2);
    expect(viewModel.urgentTotal).toBe(1);
  });

  it("loads open tasks from the CRM API with filters and sorting", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 25, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadTaskQueueViewModel({ status: "open", dueDate: "2026-05-20", owner: "Katya", sort: "priority" });

    expect(fetchMock).toHaveBeenCalledWith("/api/tasks?status=open&dueDate=2026-05-20&owner=Katya&sort=priority");
  });

  it("creates task export paths from queue filters", () => {
    expect(createTaskExportPath({ status: "open", owner: "Katya", sort: "dueDate" })).toBe(
      "/api/tasks/export.csv?status=open&owner=Katya&sort=dueDate"
    );
  });
});
