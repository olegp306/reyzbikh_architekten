import { afterEach, describe, expect, it, vi } from "vitest";
import { createPlaybookLibraryViewModelFromApi, loadPlaybookLibraryViewModel } from "./api-playbooks";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("playbook API view model", () => {
  it("maps playbook API items into visible workflow rows", () => {
    const viewModel = createPlaybookLibraryViewModelFromApi({
      items: [
        {
          id: "PB-LEAD-INTAKE",
          name: "Lead Intake",
          objective: "Parse new messages into normalized lead records.",
          trigger: "Telegram, email, manual paste",
          steps: "Detect language; Extract project facts; Create missing-data task",
          templates: "Lead acknowledgement; Missing data request",
          requiredData: "Client name; Contact channel; Request text",
          generatedOutputs: "Lead record; Client note; Follow-up task",
          status: "active",
          safetyMode: "review_required"
        },
        {
          id: "PB-LEAD-RESEARCH",
          name: "Lead Research",
          objective: "Collect public context before drafting a tailored reply.",
          trigger: "Lead has company or profile link",
          steps: "Read public profile; Summarize recent signal",
          templates: "Research summary",
          requiredData: "LinkedIn or website",
          generatedOutputs: "Research note",
          status: "draft",
          safetyMode: "task_only"
        }
      ],
      meta: { total: 6, limit: 2, offset: 0 }
    });

    expect(viewModel).toMatchObject({
      total: 6,
      activeTotal: 1,
      draftTotal: 1,
      reviewRequiredTotal: 1
    });
    expect(viewModel.rows[0]).toMatchObject({
      id: "PB-LEAD-INTAKE",
      name: "Lead Intake",
      objective: "Parse new messages into normalized lead records.",
      trigger: "Telegram, email, manual paste",
      steps: ["Detect language", "Extract project facts", "Create missing-data task"],
      templatePreview: "Lead acknowledgement; Missing data request",
      safetyMode: "review_required",
      status: "active",
      outputs: "Lead record; Client note; Follow-up task"
    });
  });

  it("loads playbook rows from the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadPlaybookLibraryViewModel();

    expect(fetchMock).toHaveBeenCalledWith("/api/playbooks");
  });
});
