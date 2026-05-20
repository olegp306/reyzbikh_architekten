import { afterEach, describe, expect, it, vi } from "vitest";
import {
  completeTask,
  approveActionPlan,
  createActionPlanFromPrompt,
  createCrmViewModelFromApi,
  createLead,
  createLeadExportPath,
  generateKpDraft,
  createResearchNoteFromBrief,
  createTaskPlanFromPrompt,
  importCrmJson,
  loadCrmViewModelForLead,
  previewLeadPrice,
  registerKpDocument,
  requestLeadMissingInfo,
  sendKp,
  updateLead
} from "./api-crm";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API CRM view model", () => {
  it("converts dashboard metric values to display strings", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: {
        metrics: [{ label: "Hot leads", value: 1, hint: "Need attention" }]
      },
      leads: { items: [] }
    });

    expect(viewModel.dashboardMetrics).toEqual([{ label: "Hot leads", value: "1", hint: "Need attention" }]);
  });

  it("maps API leads to table rows with readable labels", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-014",
            clientName: "Fam. Mueller",
            clientLanguage: "DE",
            clientNotes: "Standard EFH inquiry, prefers WhatsApp.",
            preferredLanguage: "DE",
            detectedLanguage: "DE",
            replyLanguage: "DE",
            createdDate: "2026-05-10",
            temperature: "hot",
            requestType: "efh_standard",
            urgency: "high",
            bgfM2: 145,
            isStandard: true,
            status: "kp_sent",
            outcome: "thinking",
            followupDate: "2026-05-20"
          }
        ]
      }
    });

    expect(viewModel.leadRows[0]).toMatchObject({
      id: "L-2026-014",
      client: "Fam. Mueller",
      request: "EFH standard",
      bgf: "145 m2",
      status: "KP sent",
      statusTone: "sent",
      nextTask: "Follow-up",
      nextTaskDate: "20.05",
      selected: true
    });
  });

  it("keeps API lead total metadata separate from the current page rows", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-014",
            clientName: "Fam. Mueller",
            clientLanguage: "DE",
            clientNotes: "Standard EFH inquiry, prefers WhatsApp.",
            createdDate: "2026-05-10",
            temperature: "hot",
            requestType: "efh_standard",
            urgency: "high",
            isStandard: true,
            status: "kp_sent",
            outcome: "thinking"
          }
        ],
        meta: {
          total: 3,
          limit: 1,
          offset: 0
        }
      }
    });

    expect(viewModel.leadRows).toHaveLength(1);
    expect(viewModel.leadTotal).toBe(3);
    expect(viewModel.leadLimit).toBe(1);
    expect(viewModel.leadOffset).toBe(0);
  });

  it("maps new and lost lead statuses without falling back to needs info", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-020",
            clientName: "New Client",
            createdDate: "2026-05-20",
            temperature: "warm",
            requestType: "consultation",
            urgency: "medium",
            isStandard: false,
            status: "new",
            outcome: "unknown"
          },
          {
            id: "L-2026-021",
            clientName: "Lost Client",
            createdDate: "2026-05-20",
            temperature: "cold",
            requestType: "consultation",
            urgency: "low",
            isStandard: false,
            status: "lost",
            outcome: "declined"
          }
        ]
      }
    });

    expect(viewModel.leadRows.map((lead) => ({ status: lead.status, statusTone: lead.statusTone }))).toEqual([
      { status: "New", statusTone: "active" },
      { status: "Lost", statusTone: "lost" }
    ]);
  });

  it("builds the selected lead detail model from API data", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-099",
            clientName: "Other",
            createdDate: "2026-05-20",
            temperature: "warm",
            requestType: "consultation",
            urgency: "medium",
            isStandard: false,
            status: "new",
            outcome: "unknown"
          },
          {
            id: "L-2026-014",
            clientName: "Fam. Mueller",
            clientLanguage: "DE",
            clientNotes: "Standard EFH inquiry, prefers WhatsApp.",
            createdDate: "2026-05-10",
            temperature: "hot",
            requestType: "efh_standard",
            urgency: "high",
            bgfM2: 145,
            wohnflaecheM2: 110,
            projectAddress: "Chiemgau",
            isStandard: true,
            status: "kp_sent",
            outcome: "thinking",
            rawInput: "Hallo, wir planen ein EFH im Chiemgau und brauchen ein Angebot fuer LP1-4.",
            missingData: "Cadastral number",
            leadIntelligence: {
              summary: "Private EFH client has received KP and is in thinking phase.",
              clientProfile: "Private family building a standard EFH.",
              requestUnderstanding: "Needs LP1-4 architecture offer and concise WhatsApp follow-up.",
              knownFacts: "BGF 145 m2; Chiemgau; KP already sent.",
              missingInformation: "Cadastral number",
              risksOrFlags: "Do not over-ask; keep the next message focused.",
              suggestedNextReply: "Ask in German for the cadastral number and preferred start date.",
              internalPromptNotes: "Use DE, short WhatsApp tone, review before sending."
            }
          }
        ]
      }
    });

    expect(viewModel.selectedLead.title).toBe("L-2026-014 · Fam. Mueller");
    expect(viewModel.selectedLead.fields.find((field) => field.label === "Missing data")?.value).toBe("Cadastral number");
    expect(viewModel.selectedLead.intelligence).toMatchObject({
      preferredLanguage: "DE",
      detectedLanguage: "DE",
      replyLanguage: "DE",
      originalInput: "Hallo, wir planen ein EFH im Chiemgau und brauchen ein Angebot fuer LP1-4.",
      summary: "Private EFH client has received KP and is in thinking phase.",
      requestUnderstanding: "Needs LP1-4 architecture offer and concise WhatsApp follow-up.",
      missingInformation: "Cadastral number",
      suggestedNextReply: "Ask in German for the cadastral number and preferred start date.",
      sourcePrompt: "Use DE, short WhatsApp tone, review before sending.",
      suggestedApproach: "Ask in German for the cadastral number and preferred start date."
    });
    expect(viewModel.selectedLead.intelligence.importantFacts).toEqual(
      expect.arrayContaining([
        "Request: EFH standard",
        "BGF: 145 m2",
        "Missing: Cadastral number",
        "Client note: Standard EFH inquiry, prefers WhatsApp."
      ])
    );
  });

  it("carries the selected lead status tone for the detail badge", () => {
    const viewModel = createCrmViewModelFromApi(
      {
        dashboard: { metrics: [] },
        leads: {
          items: [
            {
              id: "L-2026-016",
              clientName: "Fam. Ivanov",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "efh_bauvoranfrage",
              urgency: "medium",
              isStandard: false,
              status: "needs_info",
              outcome: "unknown"
            }
          ]
        }
      },
      "L-2026-016"
    );

    expect(viewModel.selectedLead.status).toBe("Needs info");
    expect(viewModel.selectedLead.statusTone).toBe("active");
  });

  it("selects the requested lead id when building the view model", () => {
    const viewModel = createCrmViewModelFromApi(
      {
        dashboard: { metrics: [] },
        leads: {
          items: [
            {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            },
            {
              id: "L-2026-777",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "consultation",
              urgency: "medium",
              bgfM2: 166,
              isStandard: false,
              status: "new",
              outcome: "unknown",
              missingData: "Project address"
            }
          ]
        }
      },
      "L-2026-777"
    );

    expect(viewModel.leadRows.find((lead) => lead.id === "L-2026-777")?.selected).toBe(true);
    expect(viewModel.selectedLead.title).toBe("L-2026-777 · Fam. Mueller");
    expect(viewModel.selectedLead.fields.find((field) => field.label === "BGF")?.value).toBe("166 m2");
  });

  it("keeps selected lead details when the selected lead is outside the current page", () => {
    const viewModel = createCrmViewModelFromApi(
      {
        dashboard: { metrics: [] },
        leads: {
          items: [
            {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            }
          ],
          meta: { total: 3, limit: 1, offset: 0 }
        },
        selectedLead: {
          id: "L-2026-016",
          clientName: "Fam. Ivanov",
          createdDate: "2026-05-20",
          temperature: "warm",
          requestType: "efh_bauvoranfrage",
          urgency: "medium",
          bgfM2: 128,
          isStandard: false,
          status: "needs_info",
          outcome: "unknown"
        }
      },
      "L-2026-016"
    );

    expect(viewModel.leadRows.map((lead) => lead.selected)).toEqual([false]);
    expect(viewModel.selectedLead.title).toBe("L-2026-016 · Fam. Ivanov");
    expect(viewModel.selectedLead.fields.find((field) => field.label === "BGF")?.value).toBe("128 m2");
  });

  it("falls back to the first lead when selected id is not present", () => {
    const viewModel = createCrmViewModelFromApi(
      {
        dashboard: { metrics: [] },
        leads: {
          items: [
            {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            }
          ]
        }
      },
      "L-2026-404"
    );

    expect(viewModel.leadRows[0]?.selected).toBe(true);
    expect(viewModel.selectedLead.title).toBe("L-2026-014 · Fam. Mueller");
  });

  it("posts a new lead to the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "L-2026-099",
          clientId: "C-2026-009",
          createdDate: "2026-05-20",
          temperature: "warm",
          requestType: "efh_standard",
          urgency: "medium",
          isStandard: true,
          status: "new",
          outcome: "unknown"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await createLead({
      id: "L-2026-099",
      clientId: "C-2026-009",
      createdDate: "2026-05-20",
      temperature: "warm",
      requestType: "efh_standard",
      urgency: "medium",
      isStandard: true,
      status: "new",
      outcome: "unknown",
      rawInput: "WhatsApp: new EFH request",
      preferredLanguage: "EN",
      detectedLanguage: "EN",
      replyLanguage: "EN",
      missingData: "Plot number"
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.stringContaining("\"rawInput\":\"WhatsApp: new EFH request\"")
      })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads",
      expect.objectContaining({
        body: expect.stringContaining("\"replyLanguage\":\"EN\"")
      })
    );
  });

  it("throws readable CRM API errors when create fails", async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      json: async () => ({
        error: {
          code: "invalid_relationship",
          message: "clientId must reference an existing clients record"
        }
      })
    })) as unknown as typeof fetch;

    await expect(
      createLead({
        id: "L-2026-099",
        clientId: "C-2026-404",
        createdDate: "2026-05-20",
        temperature: "warm",
        requestType: "efh_standard",
        urgency: "medium",
        isStandard: true,
        status: "new",
        outcome: "unknown"
      })
    ).rejects.toThrow("clientId must reference an existing clients record");
  });

  it("creates action plan drafts from lead prompts through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "AP-L-2026-014-20260520180000",
          objective: "Win a timber-informed reply",
          steps: "Mention timber; Draft reply; Review",
          schedule: "Review today",
          draftMessage: "Guten Tag...",
          status: "draft",
          safetyMode: "review_required"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createActionPlanFromPrompt("L-2026-014", "Mention the client's timber signal.");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads/L-2026-014/action-plans/from-prompt",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"prompt\":\"Mention the client's timber signal.\"}"
      })
    );
    expect(result).toMatchObject({
      id: "AP-L-2026-014-20260520180000",
      status: "draft",
      safetyMode: "review_required"
    });
  });

  it("approves action plans through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "AP-2026-001",
          status: "approved"
        },
        task: {
          id: "TASK-ACTION-PLAN-AP-2026-001",
          status: "open"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await approveActionPlan("AP-2026-001", { dueDate: "2026-05-21" });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/action-plans/AP-2026-001/approve",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"dueDate\":\"2026-05-21\"}"
      })
    );
    expect(result).toMatchObject({
      item: { id: "AP-2026-001", status: "approved" },
      task: { id: "TASK-ACTION-PLAN-AP-2026-001", status: "open" }
    });
  });

  it("creates research notes from lead briefs through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "RN-L-2026-014-20260520190000",
          source: "linkedin",
          signal: "Research request: Check timber post",
          suggestedHook: "Use this context carefully and mention it only after human review.",
          status: "draft"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createResearchNoteFromBrief("L-2026-014", {
      source: "linkedin",
      sourceUrl: "https://linkedin.example/fam-mueller/post-42",
      brief: "Check timber post"
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads/L-2026-014/research-notes/from-brief",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"source\":\"linkedin\",\"sourceUrl\":\"https://linkedin.example/fam-mueller/post-42\",\"brief\":\"Check timber post\"}"
      })
    );
    expect(result).toMatchObject({
      id: "RN-L-2026-014-20260520190000",
      status: "draft"
    });
  });

  it("creates review task plans from lead prompts through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        task: {
          id: "TASK-PROMPT-L-2026-014-20260520193000",
          status: "open"
        },
        activity: {
          id: "ACT-TASK-PROMPT-L-2026-014-20260520193000"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createTaskPlanFromPrompt("L-2026-014", {
      prompt: "Follow up next Tuesday morning.",
      dueDate: "2026-05-26"
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads/L-2026-014/tasks/from-prompt",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"prompt\":\"Follow up next Tuesday morning.\",\"dueDate\":\"2026-05-26\"}"
      })
    );
    expect(result).toMatchObject({
      task: { id: "TASK-PROMPT-L-2026-014-20260520193000", status: "open" }
    });
  });

  it("loads the CRM view model with lead list query parameters", async () => {
    const fetchMock = vi.fn(async (path: string) => ({
      ok: true,
      json: async () =>
        path === "/api/dashboard"
          ? { metrics: [] }
          : {
              items: [
                {
                  id: "L-2026-016",
                  clientName: "Fam. Ivanov",
                  createdDate: "2026-05-20",
                  temperature: "warm",
                  requestType: "efh_bauvoranfrage",
                  urgency: "medium",
                  isStandard: false,
                  status: "needs_info",
                  outcome: "unknown"
                }
              ],
              meta: { total: 1, limit: 10, offset: 0 }
            }
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadCrmViewModelForLead("L-2026-016", {
      search: "ivanov",
      status: "needs_info",
      sort: "client",
      limit: 10,
      offset: 0
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/dashboard");
    expect(fetchMock).toHaveBeenCalledWith("/api/leads?search=ivanov&status=needs_info&sort=client&limit=10&offset=0");
  });

  it("builds lead export URLs from query parameters", () => {
    expect(createLeadExportPath({ search: "ivanov", status: "needs_info", sort: "client" })).toBe(
      "/api/leads/export.csv?search=ivanov&status=needs_info&sort=client"
    );
  });

  it("builds a base lead export URL without table controls", () => {
    expect(createLeadExportPath()).toBe("/api/leads/export.csv");
  });

  it("loads selected lead details outside the current list page", async () => {
    const fetchMock = vi.fn(async (path: string) => ({
      ok: true,
      json: async () => {
        if (path === "/api/dashboard") {
          return { metrics: [] };
        }

        if (path === "/api/leads/L-2026-016") {
          return {
            item: {
              id: "L-2026-016",
              clientName: "Fam. Ivanov",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "efh_bauvoranfrage",
              urgency: "medium",
              isStandard: false,
              status: "needs_info",
              outcome: "unknown"
            }
          };
        }

        return {
          items: [
            {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            }
          ],
          meta: { total: 3, limit: 1, offset: 0 }
        };
      }
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const viewModel = await loadCrmViewModelForLead("L-2026-016", { limit: 1, offset: 0 });

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-016");
    expect(viewModel.selectedLead.title).toBe("L-2026-016 · Fam. Ivanov");
    expect(viewModel.leadRows.map((lead) => lead.id)).toEqual(["L-2026-014"]);
  });

  it("loads selected lead related records into the detail timeline", async () => {
    const fetchMock = vi.fn(async (path: string) => ({
      ok: true,
      json: async () => {
        if (path === "/api/dashboard") {
          return { metrics: [] };
        }

        if (path === "/api/leads/L-2026-014") {
          return {
            item: {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            }
          };
        }

        if (path === "/api/leads/L-2026-014/related") {
          return {
            activities: [
              {
                id: "ACT-2026-002",
                subject: "KP sent via WhatsApp",
                summary: "Marked by Katya. Follow-up task created for 7 days later."
              }
            ],
            tasks: [
              {
                id: "TASK-2026-001",
                title: "Follow up Fam. Mueller",
                description: "Check whether they want to proceed after KP.",
                dueDate: "2026-05-20",
                status: "open"
              }
            ],
            documents: [
              {
                id: "DOC-2026-018",
                title: "Angebot LP1-4 Fam. Mueller",
                documentStatus: "sent"
              }
            ],
            projects: [
              {
                id: "P-L-2026-014",
                projectName: "Fam. Mueller project",
                status: "draft"
              }
            ],
            researchNotes: [
              {
                id: "RN-2026-001",
                source: "linkedin",
                signal: "Client shared interest in sustainable timber construction.",
                summary: "Connect LP1-4 planning with material choices.",
                suggestedHook: "Mention early LP1-2 decisions protecting the timber budget.",
                status: "reviewed"
              }
            ],
            actionPlans: [
              {
                id: "AP-2026-001",
                objective: "Personalized follow-up for Fam. Mueller without auto-sending.",
                steps: "Draft German follow-up; Schedule human review",
                schedule: "Review on 2026-05-23; research check every 10 days",
                draftMessage: "Guten Tag Familie Mueller...",
                status: "draft",
                safetyMode: "review_required"
              }
            ]
          };
        }

        return {
          items: [
            {
              id: "L-2026-014",
              clientName: "Fam. Mueller",
              createdDate: "2026-05-10",
              temperature: "hot",
              requestType: "efh_standard",
              urgency: "high",
              isStandard: true,
              status: "kp_sent",
              outcome: "thinking"
            }
          ]
        };
      }
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const viewModel = await loadCrmViewModelForLead("L-2026-014");

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-014/related");
    expect(viewModel.selectedLeadEvents).toEqual([
      {
        type: "activity",
        title: "KP sent via WhatsApp",
        description: "Marked by Katya. Follow-up task created for 7 days later."
      },
      {
        type: "task",
        id: "TASK-2026-001",
        status: "open",
        title: "Task: Follow up Fam. Mueller",
        description: "Due 20.05 · Check whether they want to proceed after KP."
      },
      {
        type: "document",
        title: "Document: Angebot LP1-4 Fam. Mueller",
        description: "Status: sent"
      },
      {
        type: "project",
        title: "Project: Fam. Mueller project",
        description: "Status: draft"
      },
      {
        type: "research",
        title: "Research: linkedin",
        description: "Client shared interest in sustainable timber construction. Hook: Mention early LP1-2 decisions protecting the timber budget."
      },
      {
        type: "plan",
        id: "AP-2026-001",
        status: "draft",
        title: "Plan: Personalized follow-up for Fam. Mueller without auto-sending.",
        description: "Review on 2026-05-23; research check every 10 days. Draft: Guten Tag Familie Mueller..."
      }
    ]);
  });

  it("patches a lead through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "L-2026-014",
          status: "won"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await updateLead("L-2026-014", { status: "won" });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/leads/L-2026-014",
      expect.objectContaining({
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{\"status\":\"won\"}"
      })
    );
  });

  it("generates KP draft documents through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        item: { id: "DOC-KP-DRAFT-L-2026-014-2026-05-20", documentStatus: "draft" },
        lead: { id: "L-2026-014", status: "kp_draft_created" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await generateKpDraft("L-2026-014");

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-014/generate-kp", { method: "POST" });
    expect(result.item.documentStatus).toBe("draft");
    expect(result.lead.status).toBe("kp_draft_created");
  });

  it("previews lead price table matches through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        leadId: "L-2026-014",
        priceRowId: "PRICE-2026-010",
        amountNetEur: 8380,
        amountGrossEur: 9970,
        canGenerateKp: true
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await previewLeadPrice("L-2026-014");

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-014/price-preview");
    expect(result.canGenerateKp).toBe(true);
    expect(result.amountGrossEur).toBe(9970);
  });

  it("registers existing KP documents through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        item: { id: "DOC-KP-REGISTERED-L-2026-016-2026-05-20", documentStatus: "draft" },
        lead: { id: "L-2026-016", status: "kp_draft_created" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await registerKpDocument("L-2026-016", {
      title: "Manual KP Fam. Ivanov",
      fileLink: "drive://offers/manual-ivanov.pdf",
      amountNetEur: 9100,
      amountGrossEur: 10829,
      language: "RU"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-016/register-kp", {
      body: JSON.stringify({
        title: "Manual KP Fam. Ivanov",
        fileLink: "drive://offers/manual-ivanov.pdf",
        amountNetEur: 9100,
        amountGrossEur: 10829,
        language: "RU"
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.documentStatus).toBe("draft");
    expect(result.lead.status).toBe("kp_draft_created");
  });

  it("requests missing lead information through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        lead: { id: "L-2026-016", status: "needs_info", followupDate: "2026-05-22" },
        task: { id: "TASK-MISSING-INFO-L-2026-016-2026-05-22", status: "open" },
        activity: { id: "ACT-MISSING-INFO-L-2026-016-2026-05-20" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await requestLeadMissingInfo("L-2026-016", "Please clarify plot address.");

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-016/request-info", {
      body: JSON.stringify({ summary: "Please clarify plot address." }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.lead.status).toBe("needs_info");
    expect(result.task.status).toBe("open");
  });

  it("marks KP documents as sent through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        lead: { id: "L-2026-014", status: "kp_sent" },
        document: { id: "DOC-KP-SENT-L-2026-014-2026-05-20", documentStatus: "sent" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await sendKp("L-2026-014", "whatsapp");

    expect(fetchMock).toHaveBeenCalledWith("/api/leads/L-2026-014/send-kp", {
      body: JSON.stringify({ channel: "whatsapp" }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.lead.status).toBe("kp_sent");
    expect(result.document?.documentStatus).toBe("sent");
  });

  it("throws readable CRM API errors when update fails", async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      json: async () => ({
        error: {
          code: "invalid_enum",
          message: "status must be one of: new, needs_info, kp_manual"
        }
      })
    })) as unknown as typeof fetch;

    await expect(updateLead("L-2026-014", { status: "sent_to_mars" })).rejects.toThrow(
      "status must be one of: new, needs_info, kp_manual"
    );
  });

  it("previews CRM JSON imports through the API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        dryRun: true,
        created: 2,
        skipped: 0,
        errors: [],
        resources: {
          clients: { created: 1, skipped: 0, errors: 0 },
          leads: { created: 1, skipped: 0, errors: 0 }
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await importCrmJson({ resources: { clients: [], leads: [] } }, true);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/import",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"resources\":{\"clients\":[],\"leads\":[]},\"dryRun\":true}"
      })
    );
    expect(result.created).toBe(2);
  });

  it("applies CRM JSON imports through the API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        dryRun: false,
        created: 1,
        skipped: 0,
        errors: [],
        resources: {
          clients: { created: 1, skipped: 0, errors: 0 }
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await importCrmJson({ resources: { clients: [] } }, false);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/import",
      expect.objectContaining({
        method: "POST",
        body: "{\"resources\":{\"clients\":[]},\"dryRun\":false}"
      })
    );
  });

  it("completes tasks through the CRM API", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        task: {
          id: "TASK-2026-001",
          status: "done"
        },
        lead: {
          id: "L-2026-014",
          outcome: "thinking"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await completeTask("TASK-2026-001", {
      outcome: "thinking",
      summary: "Client needs the weekend."
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks/TASK-2026-001/complete",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{\"outcome\":\"thinking\",\"summary\":\"Client needs the weekend.\"}"
      })
    );
    expect(result.task.status).toBe("done");
  });
});
