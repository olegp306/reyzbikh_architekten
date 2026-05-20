import { afterEach, describe, expect, it, vi } from "vitest";
import {
  coldTouchActions,
  assignProjectTeamMember,
  convertColdTarget,
  createEntityWorkspaceViewModelFromApi,
  loadEntityWorkspaceViewModel,
  loadProjectWorkspaceReadiness,
  logColdTargetTouch,
  recordColdTargetResponse,
  saveProjectWorkspaceLinks
} from "./api-entity-workspaces";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("entity workspace view models", () => {
  it("maps clients into contact-focused workspace rows", () => {
    const viewModel = createEntityWorkspaceViewModelFromApi("clients", {
      items: [
        {
          id: "C-2026-009",
          name: "Fam. Mueller",
          clientType: "private",
          language: "DE",
          source: "referral",
          email: "mueller@example.com",
          whatsapp: "+49 170 000000",
          notes: "Prefers WhatsApp."
        }
      ],
      meta: { total: 3, limit: 1, offset: 0 }
    });

    expect(viewModel).toMatchObject({
      title: "Clients",
      total: 3,
      kpis: [
        { label: "Clients", value: "3", hint: "People and companies" },
        { label: "Private", value: "1", hint: "Private Bauherrschaft" },
        { label: "Bautraeger", value: "0", hint: "B2B clients" }
      ],
      rows: [
        {
          id: "C-2026-009",
          title: "Fam. Mueller",
          detail: "private - DE",
          status: "referral",
          meta: "mueller@example.com - +49 170 000000",
          note: "Prefers WhatsApp."
        }
      ]
    });
  });

  it("maps projects into operational workspace rows", () => {
    const viewModel = createEntityWorkspaceViewModelFromApi("projects", {
      items: [
        {
          id: "P-2026-004",
          projectName: "Mueller EFH LP1-4",
          projectAddress: "Chiemgau",
          currentPhase: "ecosystem",
          status: "active",
          totalGrossEur: 9970,
          lphScope: "LP1-4",
          workspaceChecklist: "1 open setup task"
        }
      ]
    });

    expect(viewModel.kpis).toEqual([
      { label: "Projects", value: "1", hint: "Signed workspaces" },
      { label: "Active", value: "1", hint: "In operation" },
      { label: "Gross", value: "9.970 EUR", hint: "Visible pipeline value" }
    ]);
    expect(viewModel.rows[0]).toMatchObject({
      title: "Mueller EFH LP1-4",
      detail: "Chiemgau - LP1-4",
      status: "active",
      meta: "ecosystem",
      note: "9.970 EUR gross - 1 open setup task"
    });
  });

  it("defines visible cold outreach touch actions", () => {
    expect(coldTouchActions).toEqual([
      { channel: "email", label: "Email" },
      { channel: "linkedin", label: "LinkedIn" },
      { channel: "call", label: "Call" }
    ]);
  });

  it("maps cold targets into cadence workspace rows", () => {
    const viewModel = createEntityWorkspaceViewModelFromApi("cold-targets", {
      items: [
        {
          id: "T-2026-001",
          companyName: "Projektbau Chiemgau GmbH",
          region: "Chiemgau",
          contactPerson: "Philipp Buerstlinger",
          fitScore: 5,
          priority: "high",
          currentTouch: 0,
          nextTouchDate: "2026-05-20",
          outcome: "not_started",
          notesResearch: "Good fit for LP1-4 planning capacity."
        }
      ]
    });

    expect(viewModel.kpis).toEqual([
      { label: "Targets", value: "1", hint: "Bautraeger cadence" },
      { label: "High priority", value: "1", hint: "Best next outreach" },
      { label: "Interested", value: "0", hint: "Ready to convert" }
    ]);
    expect(viewModel.rows[0]).toMatchObject({
      title: "Projektbau Chiemgau GmbH",
      detail: "Chiemgau - Philipp Buerstlinger",
      status: "not_started",
      meta: "Touch 0 - fit 5 - due 20.05",
      note: "Due 20.05 - Good fit for LP1-4 planning capacity."
    });
  });

  it("loads entity workspace data from the matching API path", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadEntityWorkspaceViewModel("projects");

    expect(fetchMock).toHaveBeenCalledWith("/api/projects");
  });

  it("loads due cold targets through the cadence query", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadEntityWorkspaceViewModel("cold-targets", { dueBefore: "2026-05-21" });

    expect(fetchMock).toHaveBeenCalledWith("/api/cold-targets?dueBefore=2026-05-21");
  });

  it("converts cold targets through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        created: true,
        client: { id: "C-T-2026-001" },
        lead: { id: "L-T-2026-001" },
        target: { id: "T-2026-001", outcome: "responded_interested" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await convertColdTarget("T-2026-001");

    expect(fetchMock).toHaveBeenCalledWith("/api/cold-targets/T-2026-001/convert", { method: "POST" });
    expect(result.lead.id).toBe("L-T-2026-001");
  });

  it("logs cold target cadence touches through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        target: { id: "T-2026-002", currentTouch: 1, nextTouchDate: "2026-05-27" },
        nextTaskId: "TASK-COLD-NEXT-T-2026-002-1"
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await logColdTargetTouch("T-2026-002", "linkedin", "LinkedIn request sent.");

    expect(fetchMock).toHaveBeenCalledWith("/api/cold-targets/T-2026-002/touch", {
      body: JSON.stringify({ channel: "linkedin", summary: "LinkedIn request sent." }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.nextTaskId).toBe("TASK-COLD-NEXT-T-2026-002-1");
  });

  it("records cold target response outcomes through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        target: { id: "T-2026-002", outcome: "responded_interested" },
        activity: { id: "ACT-COLD-RESPONSE-T-2026-002-2026-05-20" },
        task: { id: "TASK-COLD-CONVERT-T-2026-002", taskType: "manual_review" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await recordColdTargetResponse("T-2026-002", "responded_interested", "Asked for a call.");

    expect(fetchMock).toHaveBeenCalledWith("/api/cold-targets/T-2026-002/response", {
      body: JSON.stringify({ outcome: "responded_interested", summary: "Asked for a call." }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.target.outcome).toBe("responded_interested");
    expect(result.task?.id).toBe("TASK-COLD-CONVERT-T-2026-002");
  });

  it("saves project workspace links through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        item: {
          id: "P-L-2026-016",
          driveLink: "https://drive.example/project",
          telegramLink: "https://t.me/project",
          hubstaffLink: "https://hubstaff.example/project",
          workspaceChecklist: "0 open setup tasks"
        }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await saveProjectWorkspaceLinks("P-L-2026-016", {
      driveLink: "https://drive.example/project",
      telegramLink: "https://t.me/project",
      whatsappLink: "https://wa.me/491700000000",
      hubstaffLink: "https://hubstaff.example/project",
      analysisLink: "https://analysis.example/project"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/projects/P-L-2026-016/workspace-links", {
      body: JSON.stringify({
        driveLink: "https://drive.example/project",
        telegramLink: "https://t.me/project",
        whatsappLink: "https://wa.me/491700000000",
        hubstaffLink: "https://hubstaff.example/project",
        analysisLink: "https://analysis.example/project"
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.workspaceChecklist).toBe("0 open setup tasks");
  });

  it("loads project workspace readiness through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        projectId: "P-L-2026-016",
        ready: false,
        checklist: "3 of 5 links, 1 roles, 0 open setup tasks",
        openSetupTasks: 0,
        requiredLinks: [{ field: "driveLink", complete: true }],
        teamRoles: [{ role: "main_architect", assigned: true }]
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await loadProjectWorkspaceReadiness("P-L-2026-016");

    expect(fetchMock).toHaveBeenCalledWith("/api/projects/P-L-2026-016/workspace-readiness");
    expect(result.checklist).toBe("3 of 5 links, 1 roles, 0 open setup tasks");
  });

  it("assigns project team members through the CRM API workflow", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({
        item: { id: "PT-P-L-2026-016-main_architect", role: "main_architect" },
        project: { id: "P-L-2026-016", currentPhase: "client_onboarding" }
      })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await assignProjectTeamMember("P-L-2026-016", {
      personName: "Katya Reyzbikh",
      role: "main_architect",
      email: "katya@example.com"
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/projects/P-L-2026-016/team-members", {
      body: JSON.stringify({
        personName: "Katya Reyzbikh",
        role: "main_architect",
        email: "katya@example.com"
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    expect(result.item.role).toBe("main_architect");
    expect(result.project.currentPhase).toBe("client_onboarding");
  });
});
