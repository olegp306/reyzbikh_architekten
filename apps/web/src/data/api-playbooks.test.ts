import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createPlaybookFromPrompt,
  createMessageTemplateLibraryViewModelFromApi,
  createPlaybookLibraryViewModelFromApi,
  loadMessageTemplateLibraryViewModel,
  loadPlaybookLibraryViewModel,
  updateMessageTemplate
} from "./api-playbooks";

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

  it("creates a draft playbook from a prompt", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "PB-PROMPT-20260520200000",
          name: "Prompt workflow draft",
          objective: "Check LinkedIn every 10 days and create a review task.",
          trigger: "Manual prompt-created workflow draft",
          steps: "Parse prompt; Draft message; Create review task",
          templates: "Draft message",
          requiredData: "prompt, public source URL",
          generatedOutputs: "draft playbook, review task",
          status: "draft",
          safetyMode: "review_required"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const row = await createPlaybookFromPrompt("Check LinkedIn every 10 days and create a review task.");

    expect(row).toMatchObject({
      id: "PB-PROMPT-20260520200000",
      name: "Prompt workflow draft",
      status: "draft",
      safetyMode: "review_required",
      steps: ["Parse prompt", "Draft message", "Create review task"]
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/playbooks/from-prompt",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"prompt\":\"Check LinkedIn every 10 days and create a review task.\"}"
      })
    );
  });

  it("maps message template API items into editable rows", () => {
    const viewModel = createMessageTemplateLibraryViewModelFromApi({
      items: [
        {
          id: "MT-KP-FOLLOW-UP-DE",
          name: "KP follow-up German",
          playbookId: "PB-KP-FOLLOW-UP",
          channel: "email",
          language: "DE",
          subject: "Kurze Nachfrage",
          body: "Guten Tag {{clientName}}...",
          variables: "clientName,kpLink",
          status: "active",
          safetyMode: "review_required"
        }
      ],
      meta: { total: 1, limit: 1, offset: 0 }
    });

    expect(viewModel).toMatchObject({
      total: 1,
      activeTotal: 1,
      draftTotal: 0
    });
    expect(viewModel.rows[0]).toMatchObject({
      id: "MT-KP-FOLLOW-UP-DE",
      label: "KP follow-up German",
      meta: "DE - email - PB-KP-FOLLOW-UP",
      subject: "Kurze Nachfrage",
      variables: ["clientName", "kpLink"],
      status: "active"
    });
  });

  it("loads and updates message templates through the CRM API", async () => {
    const fetchMock = vi.fn(async (path: string) => ({
      ok: true,
      json: async () =>
        path === "/api/message-templates"
          ? { items: [], meta: { total: 0, limit: 0, offset: 0 } }
          : {
              item: {
                id: "MT-KP-FOLLOW-UP-DE",
                name: "KP follow-up German",
                playbookId: "PB-KP-FOLLOW-UP",
                channel: "email",
                language: "DE",
                subject: "Kurze Nachfrage",
                body: "Guten Tag {{clientName}}...",
                variables: "clientName",
                status: "active",
                safetyMode: "review_required"
              }
            }
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadMessageTemplateLibraryViewModel();
    await updateMessageTemplate("MT-KP-FOLLOW-UP-DE", {
      subject: "Kurze Nachfrage",
      body: "Guten Tag {{clientName}}...",
      status: "active"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/message-templates");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/message-templates/MT-KP-FOLLOW-UP-DE",
      expect.objectContaining({
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{\"subject\":\"Kurze Nachfrage\",\"body\":\"Guten Tag {{clientName}}...\",\"status\":\"active\"}"
      })
    );
  });
});
