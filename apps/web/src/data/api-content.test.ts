import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createContentCase,
  createContentExportPath,
  createContentListViewModelFromApi,
  draftContentCase,
  loadContentListViewModel,
  publishContentCase,
  scheduleContentCase,
  submitContentCaseForReview
} from "./api-content";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API content list view model", () => {
  it("maps API content cases into table rows and totals", () => {
    const viewModel = createContentListViewModelFromApi({
      items: [
        {
          id: "CASE-2026-001",
          caseDate: "2026-05-19",
          contentType: "technical_solution",
          coreIdea: "How early BGF clarity prevents offer drift.",
          recommendedChannels: "telegram_ru,linkedin_de",
          status: "idea",
          owner: "Katya"
        },
        {
          id: "CASE-2026-002",
          caseDate: "2026-05-20",
          contentType: "case_study",
          coreIdea: "How a call becomes a publishable case.",
          recommendedChannels: "linkedin_de",
          status: "review",
          owner: "Assistant"
        }
      ],
      meta: { total: 2, limit: 25, offset: 0 }
    });

    expect(viewModel.rows).toEqual([
      {
        id: "CASE-2026-001",
        coreIdea: "How early BGF clarity prevents offer drift.",
        detail: "technical_solution - telegram_ru,linkedin_de",
        caseDate: "19.05",
        status: "idea",
        owner: "Katya"
      },
      {
        id: "CASE-2026-002",
        coreIdea: "How a call becomes a publishable case.",
        detail: "case_study - linkedin_de",
        caseDate: "20.05",
        status: "review",
        owner: "Assistant"
      }
    ]);
    expect(viewModel.total).toBe(2);
    expect(viewModel.ideaTotal).toBe(1);
    expect(viewModel.reviewTotal).toBe(1);
  });

  it("loads content cases from the CRM API with filters", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 25, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadContentListViewModel({ status: "review", contentType: "case_study", owner: "Assistant" });

    expect(fetchMock).toHaveBeenCalledWith("/api/content?status=review&contentType=case_study&owner=Assistant");
  });

  it("builds content export URLs from active filters", () => {
    expect(createContentExportPath({ status: "idea", contentType: "technical_solution", owner: "Katya" })).toBe(
      "/api/content/export.csv?status=idea&contentType=technical_solution&owner=Katya"
    );
  });

  it("builds a base content export URL without filters", () => {
    expect(createContentExportPath()).toBe("/api/content/export.csv");
  });

  it("creates content cases through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({ item: { id: "CASE-20260520221000", status: "idea" } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createContentCase({
      coreIdea: "Turn a site observation into a LinkedIn case post.",
      contentType: "case_study",
      recommendedChannels: "linkedin_de",
      owner: "Katya",
      transcript: "Client described why the offer was easy to approve.",
      missingMaterials: "Before/after plan screenshot"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/content", {
      body: expect.stringContaining("Before/after plan screenshot"),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.id).toBe("CASE-20260520221000");
  });

  it("publishes content cases through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: { id: "CASE-2026-001", status: "published" },
        task: { id: "TASK-CONTENT-PUBLISH-CASE-2026-001", status: "done" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await publishContentCase("CASE-2026-001", "linkedin_de");

    expect(fetchMock).toHaveBeenCalledWith("/api/content/CASE-2026-001/publish", {
      body: JSON.stringify({ channel: "linkedin_de" }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.status).toBe("published");
    expect(result.task?.status).toBe("done");
  });

  it("submits content cases for review through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: { id: "CASE-2026-001", status: "review" },
        task: { id: "TASK-CONTENT-REVIEW-CASE-2026-001", status: "open" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await submitContentCaseForReview("CASE-2026-001");

    expect(fetchMock).toHaveBeenCalledWith("/api/content/CASE-2026-001/submit-review", { method: "POST" });
    expect(result.item.status).toBe("review");
    expect(result.task.status).toBe("open");
  });

  it("drafts content cases through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: { id: "CASE-2026-001", status: "needs_visuals", transcript: "Transcript", missingMaterials: "Screenshot" },
        activity: { id: "ACT-CONTENT-DRAFT-CASE-2026-001-2026-05-20" },
        task: { id: "TASK-CONTENT-MATERIALS-CASE-2026-001", status: "open" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await draftContentCase("CASE-2026-001", {
      transcript: "Transcript",
      missingMaterials: "Screenshot"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/content/CASE-2026-001/draft", {
      body: JSON.stringify({ transcript: "Transcript", missingMaterials: "Screenshot" }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.status).toBe("needs_visuals");
    expect(result.task?.status).toBe("open");
  });

  it("schedules content cases through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: { id: "CASE-2026-001", status: "scheduled", scheduledFor: "2026-05-24" },
        task: { id: "TASK-CONTENT-PUBLISH-CASE-2026-001", status: "open" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await scheduleContentCase("CASE-2026-001", "2026-05-24", "linkedin_de");

    expect(fetchMock).toHaveBeenCalledWith("/api/content/CASE-2026-001/schedule", {
      body: JSON.stringify({ scheduledFor: "2026-05-24", channel: "linkedin_de" }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.status).toBe("scheduled");
    expect(result.task.id).toBe("TASK-CONTENT-PUBLISH-CASE-2026-001");
  });
});
