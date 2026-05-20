import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";

describe("CRM API", () => {
  const app = createApp();

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "reyzbikh-crm-api" });
  });

  it("lists sample leads with related client names", async () => {
    const response = await request(app).get("/api/leads");

    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({
      id: "L-2026-014",
      clientName: "Fam. Mueller"
    });
  });

  it("returns lead details with related client names", async () => {
    const response = await request(app).get("/api/leads/L-2026-016");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "L-2026-016",
      clientName: "Fam. Ivanov",
      clientLanguage: "RU",
      clientNotes: "Needs Bauvoranfrage clarification.",
      preferredLanguage: "RU",
      detectedLanguage: "RU",
      replyLanguage: "RU",
      rawInput: expect.stringContaining("Referral lead"),
      leadIntelligence: expect.objectContaining({
        summary: expect.stringContaining("Bauvoranfrage"),
        missingInformation: expect.stringContaining("plot"),
        suggestedNextReply: expect.stringContaining("RU")
      })
    });
  });

  it("lists sample activities", async () => {
    const response = await request(app).get("/api/activities");

    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({
      id: "ACT-2026-001",
      leadId: "L-2026-014",
      subject: "KP generated from Price Table"
    });
  });

  it("filters documents by status, type, and lead", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp)
      .post("/api/documents")
      .send({
        id: "DOC-2026-901",
        createdAt: "2026-05-14T09:00:00.000Z",
        documentDate: "2026-05-14",
        documentType: "vertrag",
        documentStatus: "draft",
        title: "Draft contract Fam. Ivanov",
        clientId: "C-2026-011",
        leadId: "L-2026-016",
        templateSource: "Contract_Template",
        fileLink: "docs://contracts/DOC-2026-901",
        version: "v1",
        language: "DE",
        owner: "Katya"
      });

    const byStatus = await request(isolatedApp).get("/api/documents?documentStatus=sent");
    const byType = await request(isolatedApp).get("/api/documents?documentType=vertrag");
    const byLead = await request(isolatedApp).get("/api/documents?leadId=L-2026-016");

    expect(byStatus.body.items.map((document: { id: string }) => document.id)).toEqual(["DOC-2026-018"]);
    expect(byType.body.items.map((document: { id: string }) => document.id)).toEqual(["DOC-2026-901"]);
    expect(byLead.body.items.map((document: { id: string }) => document.id)).toEqual(["DOC-2026-901"]);
  });

  it("filters content cases by status, type, and owner", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp)
      .post("/api/content")
      .send({
        id: "CASE-2026-902",
        createdAt: "2026-05-20T08:00:00.000Z",
        caseDate: "2026-05-20",
        sourceType: "client_call",
        leadId: "L-2026-014",
        contentType: "case_study",
        coreIdea: "How a client call becomes a case study.",
        languageSource: "DE",
        recommendedChannels: "linkedin_de",
        status: "review",
        owner: "Assistant"
      });

    const byStatus = await request(isolatedApp).get("/api/content?status=review");
    const byType = await request(isolatedApp).get("/api/content?contentType=case_study");
    const byOwner = await request(isolatedApp).get("/api/content?owner=Assistant");

    expect(byStatus.body.items.map((contentCase: { id: string }) => contentCase.id)).toEqual(["CASE-2026-902"]);
    expect(byType.body.items.map((contentCase: { id: string }) => contentCase.id)).toEqual(["CASE-2026-902"]);
    expect(byOwner.body.items.map((contentCase: { id: string }) => contentCase.id)).toEqual(["CASE-2026-902"]);
  });

  it("publishes a content case and records a publication activity", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T15:30:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/publish").send({ channel: "linkedin_de" });
    const activities = await request(isolatedApp).get("/api/activities?limit=100");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "CASE-2026-001",
      status: "published",
      publishedAt: "2026-05-20T15:30:00.000Z"
    });
    expect(activities.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "ACT-CONTENT-PUBLISH-CASE-2026-001",
          caseId: "CASE-2026-001",
          activityType: "publication",
          subject: "Content published",
          summary: "Published CASE-2026-001 to linkedin_de."
        })
      ])
    );

    vi.useRealTimers();
  });

  it("submits a content case for review and creates an editorial task", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T16:00:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/submit-review").send();
    const tasks = await request(isolatedApp).get("/api/tasks?caseId=CASE-2026-001&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "CASE-2026-001",
      status: "review"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-CONTENT-REVIEW-CASE-2026-001",
      taskType: "content_review",
      caseId: "CASE-2026-001",
      title: "Review content case: CASE-2026-001"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-CONTENT-REVIEW-CASE-2026-001",
          status: "open"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("drafts a content case with transcript and missing material notes", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T16:30:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/draft").send({
      transcript: "Client explained why early BGF clarity saved two offer revisions.",
      missingMaterials: "Before/after plan screenshot"
    });

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "CASE-2026-001",
      status: "needs_visuals",
      transcript: "Client explained why early BGF clarity saved two offer revisions.",
      missingMaterials: "Before/after plan screenshot",
      draftedAt: "2026-05-20T16:30:00.000Z"
    });
    expect(response.body.activity).toMatchObject({
      subject: "Content drafted",
      sourceWorkflow: "L04"
    });

    vi.useRealTimers();
  });

  it("marks drafted content as needing visuals and creates a material task", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T16:45:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/draft").send({
      transcript: "Client explained the construction sequence.",
      missingMaterials: "Approved before/after plan screenshot"
    });
    const tasks = await request(isolatedApp).get("/api/tasks?caseId=CASE-2026-001&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "CASE-2026-001",
      status: "needs_visuals",
      missingMaterials: "Approved before/after plan screenshot"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-CONTENT-MATERIALS-CASE-2026-001",
      taskType: "manual_review",
      dueDate: "2026-05-21",
      sourceWorkflow: "L04"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-CONTENT-MATERIALS-CASE-2026-001",
          status: "open"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("schedules a reviewed content case and creates a publication task", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T17:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/content/CASE-2026-001/submit-review").send();
    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/schedule").send({
      scheduledFor: "2026-05-24",
      channel: "linkedin_de"
    });
    const tasks = await request(isolatedApp).get("/api/tasks?caseId=CASE-2026-001&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "CASE-2026-001",
      status: "scheduled",
      scheduledFor: "2026-05-24",
      scheduledChannel: "linkedin_de"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-CONTENT-PUBLISH-CASE-2026-001",
      taskType: "publish",
      dueDate: "2026-05-24",
      sourceWorkflow: "L04"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-CONTENT-PUBLISH-CASE-2026-001",
          status: "open"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("completes the publication task when a scheduled content case is published", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T15:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/content/CASE-2026-001/submit-review").send();
    await request(isolatedApp).post("/api/content/CASE-2026-001/schedule").send({
      scheduledFor: "2026-05-24",
      channel: "linkedin_de"
    });
    const response = await request(isolatedApp).post("/api/content/CASE-2026-001/publish").send({ channel: "linkedin_de" });
    const tasks = await request(isolatedApp).get("/api/tasks?caseId=CASE-2026-001&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.task).toMatchObject({
      id: "TASK-CONTENT-PUBLISH-CASE-2026-001",
      status: "done",
      completedAt: "2026-05-20T15:00:00.000Z"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-CONTENT-PUBLISH-CASE-2026-001",
          status: "done"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("lists projects with workspace checklist progress", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    const response = await request(isolatedApp).get("/api/projects?limit=100");

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "P-L-2026-016",
          openWorkspaceTasks: 1,
          workspaceChecklist: "1 open setup task"
        })
      ])
    );
  });

  it("filters price table rows by year and BGF range", async () => {
    const response = await request(app).get("/api/price-table?year=2026&bgfM2=146");

    expect(response.status).toBe(200);
    expect(response.body.items.map((row: { id: string }) => row.id)).toEqual(["PRICE-2026-010"]);
    expect(response.body.meta).toEqual({ total: 1, limit: 1, offset: 0 });
  });

  it("lists feedback intake items", async () => {
    const response = await request(app).get("/api/feedback-items");

    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({
      id: "FB-2026-001",
      source: "in_app",
      appSection: "Leads",
      requestType: "ux_pain",
      status: "new"
    });
  });

  it("creates feedback intake items", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp)
      .post("/api/feedback-items")
      .send({
        id: "FB-2026-900",
        createdAt: "2026-05-20T12:00:00.000Z",
        source: "in_app",
        userName: "Katya",
        userContact: "katya@example.com",
        appSection: "Price Table",
        entityType: "price-row",
        entityId: "PRICE-2026-010",
        rawText: "It would be useful to export a selected price row into a KP draft.",
        summary: "Allow selected price rows to become KP draft inputs.",
        requestType: "feature",
        priority: "medium",
        status: "new",
        lastUserActions: "Opened Price Table and filtered BGF 146.",
        relatedFeedbackIds: ""
      });

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "FB-2026-900",
      appSection: "Price Table",
      requestType: "feature"
    });
  });

  it("validates feedback request types", async () => {
    const response = await request(app)
      .post("/api/feedback-items")
      .send({
        id: "FB-2026-901",
        createdAt: "2026-05-20T12:00:00.000Z",
        source: "in_app",
        userName: "Katya",
        appSection: "Leads",
        rawText: "Please make this magical.",
        summary: "Invalid request type test.",
        requestType: "magic",
        priority: "medium",
        status: "new",
        lastUserActions: "Opened Leads.",
        relatedFeedbackIds: ""
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "invalid_enum",
      message: expect.stringContaining("requestType must be one of")
    });
  });

  it("lists playbooks as visible workflow mechanics", async () => {
    const response = await request(app).get("/api/playbooks");

    expect(response.status).toBe(200);
    expect(response.body.items.map((playbook: { name: string }) => playbook.name)).toEqual([
      "Lead Intake",
      "KP Follow-up",
      "Cold Outreach",
      "Lead Research",
      "Client Strategy",
      "Product Feedback Intake"
    ]);
    expect(response.body.items[0]).toMatchObject({
      id: "PB-LEAD-INTAKE",
      status: "active",
      safetyMode: "review_required"
    });
  });

  it("creates a draft playbook from a natural language prompt", async () => {
    const isolatedApp = createApp({
      now: () => new Date("2026-05-20T20:00:00.000Z")
    });

    const response = await request(isolatedApp)
      .post("/api/playbooks/from-prompt")
      .send({
        prompt:
          "Every 10 days check a provided LinkedIn URL for a new client post, draft a relevant follow-up, and create a review task before sending."
      });

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "PB-PROMPT-20260520200000",
      name: "Prompt workflow draft",
      objective: expect.stringContaining("Every 10 days check"),
      trigger: "Manual prompt-created workflow draft",
      status: "draft",
      safetyMode: "review_required"
    });
    expect(response.body.item.steps).toContain("Parse prompt");
    expect(response.body.item.templates).toContain("Draft message");
    expect(response.body.item.generatedOutputs).toContain("review task");

    const list = await request(isolatedApp).get("/api/playbooks");
    expect(list.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "PB-PROMPT-20260520200000",
          status: "draft"
        })
      ])
    );
  });

  it("lists editable message templates", async () => {
    const response = await request(app).get("/api/message-templates");

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "MT-KP-FOLLOW-UP-DE",
          name: "KP follow-up German",
          language: "DE",
          status: "active",
          safetyMode: "review_required"
        })
      ])
    );
  });

  it("updates editable message template copy", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp)
      .patch("/api/message-templates/MT-KP-FOLLOW-UP-DE")
      .send({
        subject: "Kurze Nachfrage zu unserem Angebot",
        body: "Guten Tag {{clientName}}, ich wollte freundlich nachfragen, ob es Rueckfragen zum Angebot gibt.",
        status: "active"
      });

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "MT-KP-FOLLOW-UP-DE",
      subject: "Kurze Nachfrage zu unserem Angebot",
      body: "Guten Tag {{clientName}}, ich wollte freundlich nachfragen, ob es Rueckfragen zum Angebot gibt.",
      status: "active"
    });
  });

  it("lists research notes for lead context", async () => {
    const response = await request(app).get("/api/research-notes");

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "RN-2026-001",
          leadId: "L-2026-014",
          source: "linkedin",
          signal: expect.stringContaining("sustainable timber")
        })
      ])
    );
  });

  it("creates an assisted research note for a lead", async () => {
    const isolatedApp = createApp({
      now: () => new Date("2026-05-20T19:00:00.000Z")
    });

    const response = await request(isolatedApp)
      .post("/api/leads/L-2026-014/research-notes/from-brief")
      .send({
        source: "linkedin",
        sourceUrl: "https://linkedin.example/fam-mueller/post-42",
        brief: "Check the timber construction post and find a useful personalization hook."
      });

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "RN-L-2026-014-20260520190000",
      createdAt: "2026-05-20T19:00:00.000Z",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      source: "linkedin",
      sourceUrl: "https://linkedin.example/fam-mueller/post-42",
      signal: "Research request: Check the timber construction post and find a useful personalization hook.",
      suggestedHook: "Use this context carefully and mention it only after human review.",
      status: "draft"
    });

    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");
    expect(related.body.researchNotes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "RN-L-2026-014-20260520190000",
          source: "linkedin"
        })
      ])
    );
  });

  it("creates review-first task plans from a lead prompt", async () => {
    const isolatedApp = createApp({
      now: () => new Date("2026-05-20T19:30:00.000Z")
    });

    const response = await request(isolatedApp)
      .post("/api/leads/L-2026-014/tasks/from-prompt")
      .send({
        prompt: "Follow up next Tuesday morning, mention the timber research hook, and ask only for cadastral number.",
        dueDate: "2026-05-26"
      });

    expect(response.status).toBe(201);
    expect(response.body.task).toMatchObject({
      id: "TASK-PROMPT-L-2026-014-20260520193000",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      dueDate: "2026-05-26",
      taskType: "manual_review",
      priority: "high",
      title: "Review prompt task plan",
      status: "open"
    });
    expect(response.body.task.description).toContain("timber research hook");
    expect(response.body.activity).toMatchObject({
      id: "ACT-TASK-PROMPT-L-2026-014-20260520193000",
      leadId: "L-2026-014",
      subject: "Prompt task plan created"
    });

    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-PROMPT-L-2026-014-20260520193000",
          title: "Review prompt task plan"
        })
      ])
    );
  });

  it("lists AI action plans for review-first custom approaches", async () => {
    const response = await request(app).get("/api/action-plans");

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "AP-2026-001",
          leadId: "L-2026-014",
          status: "draft",
          safetyMode: "review_required",
          prompt: expect.stringContaining("timber")
        })
      ])
    );
  });

  it("lists scheduled actions with explicit review gates", async () => {
    const response = await request(app).get("/api/scheduled-actions");

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "SA-2026-001",
          leadId: "L-2026-014",
          actionType: "follow_up",
          status: "scheduled",
          safetyMode: "review_required",
          approvalRequired: true
        })
      ])
    );
  });

  it("validates scheduled action status values", async () => {
    const response = await request(app)
      .post("/api/scheduled-actions")
      .send({
        id: "SA-2026-900",
        createdAt: "2026-05-20T12:00:00.000Z",
        scheduledFor: "2026-05-26T08:30:00.000Z",
        leadId: "L-2026-014",
        clientId: "C-2026-009",
        actionType: "follow_up",
        channel: "email",
        title: "Invalid status check",
        prompt: "Draft a follow-up after human approval.",
        status: "auto_sent",
        safetyMode: "review_required",
        approvalRequired: true
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "invalid_enum",
      message: expect.stringContaining("status must be one of")
    });
  });

  it("creates an AI action plan draft from a lead prompt", async () => {
    const parser = {
      parseActionPlan: vi.fn(async () => ({
        objective: "Win a timber-informed reply",
        steps: ["Mention the timber signal", "Draft a concise German reply", "Schedule a human review"],
        schedule: "Review today, follow up in 3 days",
        draftMessage: "Danke fuer Ihre Anfrage. Wir greifen den Holzbau-Kontext direkt auf."
      }))
    };
    const isolatedApp = createApp({
      actionPlanParserClient: parser,
      now: () => new Date("2026-05-20T18:00:00.000Z")
    });

    const response = await request(isolatedApp)
      .post("/api/leads/L-2026-014/action-plans/from-prompt")
      .send({ prompt: "Use the client's sustainable timber posts as the opening hook." });

    expect(response.status).toBe(201);
    expect(parser.parseActionPlan).toHaveBeenCalledWith({
      prompt: "Use the client's sustainable timber posts as the opening hook.",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      createdAt: "2026-05-20T18:00:00.000Z"
    });
    expect(response.body.item).toMatchObject({
      id: "AP-L-2026-014-20260520180000",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      prompt: "Use the client's sustainable timber posts as the opening hook.",
      objective: "Win a timber-informed reply",
      steps: "Mention the timber signal; Draft a concise German reply; Schedule a human review",
      schedule: "Review today, follow up in 3 days",
      draftMessage: "Danke fuer Ihre Anfrage. Wir greifen den Holzbau-Kontext direkt auf.",
      status: "draft",
      safetyMode: "review_required"
    });

    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");
    expect(related.body.actionPlans).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "AP-L-2026-014-20260520180000",
          objective: "Win a timber-informed reply"
        })
      ])
    );
  });

  it("approves an AI action plan and creates visible review work", async () => {
    const isolatedApp = createApp({
      now: () => new Date("2026-05-20T18:30:00.000Z")
    });

    const response = await request(isolatedApp).post("/api/action-plans/AP-2026-001/approve").send({
      dueDate: "2026-05-21"
    });

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "AP-2026-001",
      status: "approved"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-ACTION-PLAN-AP-2026-001",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      taskType: "manual_review",
      priority: "high",
      dueDate: "2026-05-21",
      title: "Review approved action plan",
      status: "open"
    });
    expect(response.body.activity).toMatchObject({
      id: "ACT-ACTION-PLAN-AP-2026-001",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      activityType: "system_note",
      subject: "Action plan approved"
    });

    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-ACTION-PLAN-AP-2026-001",
          description: expect.stringContaining("Personalized follow-up")
        })
      ])
    );
    expect(related.body.actionPlans).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "AP-2026-001",
          status: "approved"
        })
      ])
    );
  });

  it("validates playbook safety mode", async () => {
    const response = await request(app)
      .post("/api/playbooks")
      .send({
        id: "PB-INVALID",
        name: "Invalid Playbook",
        objective: "Should fail validation.",
        trigger: "Manual",
        steps: "One step",
        templates: "One template",
        status: "draft",
        safetyMode: "auto_send_everything"
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "invalid_enum",
      message: expect.stringContaining("safetyMode must be one of")
    });
  });

  it("returns related lead activities, tasks, and documents", async () => {
    const response = await request(app).get("/api/leads/L-2026-014/related");

    expect(response.status).toBe(200);
    expect(response.body.activities.map((activity: { id: string }) => activity.id)).toEqual(["ACT-2026-001", "ACT-2026-002"]);
    expect(response.body.tasks.map((task: { id: string }) => task.id)).toEqual(["TASK-2026-001"]);
    expect(response.body.documents.map((document: { id: string }) => document.id)).toEqual(["DOC-2026-018"]);
    expect(response.body.researchNotes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "RN-2026-001",
          suggestedHook: expect.stringContaining("timber-construction budget")
        })
      ])
    );
    expect(response.body.actionPlans).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "AP-2026-001",
          schedule: expect.stringContaining("research check every 10 days")
        })
      ])
    );
    expect(response.body.scheduledActions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "SA-2026-001",
          approvalRequired: true
        })
      ])
    );
  });

  it("filters leads by status query", async () => {
    const response = await request(app).get("/api/leads?status=needs_info");

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      id: "L-2026-016",
      status: "needs_info"
    });
  });

  it("searches leads by id, client name, and request type", async () => {
    const byClient = await request(app).get("/api/leads?search=ivanov");
    const byId = await request(app).get("/api/leads?search=015");
    const byRequest = await request(app).get("/api/leads?search=bauvoranfrage");

    expect(byClient.body.items.map((lead: { id: string }) => lead.id)).toEqual(["L-2026-016"]);
    expect(byId.body.items.map((lead: { id: string }) => lead.id)).toEqual(["L-2026-015"]);
    expect(byRequest.body.items.map((lead: { id: string }) => lead.id)).toEqual(["L-2026-016"]);
  });

  it("sorts leads by client name", async () => {
    const response = await request(app).get("/api/leads?sort=client");

    expect(response.status).toBe(200);
    expect(response.body.items.map((lead: { clientName: string }) => lead.clientName)).toEqual([
      "Fam. Ivanov",
      "Fam. Mueller",
      "Hausbauhaus GmbH"
    ]);
  });

  it("paginates lead lists with total metadata", async () => {
    const response = await request(app).get("/api/leads?sort=newest&limit=2&offset=1");

    expect(response.status).toBe(200);
    expect(response.body.items.map((lead: { id: string }) => lead.id)).toEqual(["L-2026-015", "L-2026-014"]);
    expect(response.body.meta).toEqual({
      total: 3,
      limit: 2,
      offset: 1
    });
  });

  it("exports filtered leads as CSV", async () => {
    const response = await request(app).get("/api/leads/export.csv?status=needs_info");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain("reyzbikh-leads.csv");
    expect(response.text.split("\n")).toEqual([
      "id,clientName,status,requestType,urgency,bgfM2,followupDate",
      "L-2026-016,Fam. Ivanov,needs_info,efh_bauvoranfrage,medium,128,"
    ]);
  });

  it("exports filtered and sorted tasks as CSV", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp)
      .post("/api/tasks")
      .send({
        id: "TASK-2026-903",
        createdAt: "2026-05-19T09:00:00.000Z",
        dueDate: "2026-05-21",
        owner: "Katya",
        relatedEntityType: "lead",
        relatedEntityId: "L-2026-014",
        clientId: "C-2026-009",
        leadId: "L-2026-014",
        taskType: "manual_review",
        priority: "urgent",
        title: "Review imported lead",
        description: "Check imported JSON fields.",
        sourceWorkflow: "import",
        status: "open"
      });

    const response = await request(isolatedApp).get("/api/tasks/export.csv?status=open&sort=priority");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain("reyzbikh-tasks.csv");
    expect(response.text.split("\n")).toEqual([
      "id,title,status,dueDate,priority,owner,leadId,projectId,targetId",
      "TASK-2026-903,Review imported lead,open,2026-05-21,urgent,Katya,L-2026-014,,",
      "TASK-2026-001,Follow up Fam. Mueller,open,2026-05-20,high,Katya,L-2026-014,,"
    ]);
  });

  it("exports filtered documents as CSV", async () => {
    const response = await request(app).get("/api/documents/export.csv?documentStatus=sent&documentType=honorarangebot");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain("reyzbikh-documents.csv");
    expect(response.text.split("\n")).toEqual([
      "id,title,documentStatus,documentType,documentDate,owner,leadId,projectId,amountNetEur",
      "DOC-2026-018,Angebot LP1-4 Fam. Mueller,sent,honorarangebot,2026-05-13,Katya,L-2026-014,,8380"
    ]);
  });

  it("exports filtered content cases as CSV", async () => {
    const response = await request(app).get("/api/content/export.csv?status=idea&contentType=technical_solution");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain("reyzbikh-content.csv");
    expect(response.text.split("\n")).toEqual([
      "id,coreIdea,status,contentType,caseDate,owner,projectId,leadId,recommendedChannels",
      'CASE-2026-001,How early BGF clarity prevents offer drift.,idea,technical_solution,2026-05-19,Katya,P-2026-004,,"telegram_ru,linkedin_de"'
    ]);
  });

  it("previews JSON imports without mutating CRM records", async () => {
    const response = await request(app)
      .post("/api/import")
      .send({
        dryRun: true,
        resources: {
          clients: [
            {
              id: "C-2026-120",
              createdDate: "2026-05-20",
              name: "Import Preview Client",
              clientType: "private",
              language: "DE",
              source: "import"
            }
          ],
          leads: [
            {
              id: "L-2026-120",
              clientId: "C-2026-120",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "efh_standard",
              urgency: "medium",
              isStandard: true,
              status: "new",
              outcome: "unknown"
            }
          ]
        }
      });
    const fetched = await request(app).get("/api/leads/L-2026-120");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      dryRun: true,
      created: 2,
      skipped: 0,
      errors: [],
      resources: {
        clients: { created: 1, skipped: 0, errors: 0 },
        leads: { created: 1, skipped: 0, errors: 0 }
      }
    });
    expect(fetched.status).toBe(404);
  });

  it("applies valid JSON import batches", async () => {
    const isolatedApp = createApp();
    const response = await request(isolatedApp)
      .post("/api/import")
      .send({
        dryRun: false,
        resources: {
          clients: [
            {
              id: "C-2026-121",
              createdDate: "2026-05-20",
              name: "Imported Client",
              clientType: "private",
              language: "DE",
              source: "import"
            }
          ],
          leads: [
            {
              id: "L-2026-121",
              clientId: "C-2026-121",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "efh_standard",
              urgency: "medium",
              isStandard: true,
              status: "new",
              outcome: "unknown"
            }
          ]
        }
      });
    const importedLead = await request(isolatedApp).get("/api/leads/L-2026-121");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      dryRun: false,
      created: 2,
      skipped: 0,
      errors: []
    });
    expect(importedLead.status).toBe(200);
    expect(importedLead.body.item).toMatchObject({
      id: "L-2026-121",
      clientName: "Imported Client",
      status: "new"
    });
  });

  it("does not persist partial JSON import batches when any row fails validation", async () => {
    const isolatedApp = createApp();
    const response = await request(isolatedApp)
      .post("/api/import")
      .send({
        dryRun: false,
        resources: {
          clients: [
            {
              id: "C-2026-122",
              createdDate: "2026-05-20",
              name: "Partial Import Client",
              clientType: "private",
              language: "DE",
              source: "import"
            }
          ],
          leads: [
            {
              id: "L-2026-122",
              clientId: "C-2026-404",
              createdDate: "2026-05-20",
              temperature: "warm",
              requestType: "efh_standard",
              urgency: "medium",
              isStandard: true,
              status: "new",
              outcome: "unknown"
            }
          ]
        }
      });
    const importedClient = await request(isolatedApp).get("/api/clients/C-2026-122");

    expect(response.status).toBe(422);
    expect(response.body.errors).toEqual([
      {
        resource: "leads",
        id: "L-2026-122",
        message: "clientId must reference an existing clients record"
      }
    ]);
    expect(importedClient.status).toBe(404);
  });

  it("creates and reads a client", async () => {
    const created = await request(app)
      .post("/api/clients")
      .send({
        id: "C-2026-099",
        createdDate: "2026-05-20",
        name: "Neue Bauherrschaft",
        clientType: "private",
        language: "DE",
        source: "manual"
      });

    expect(created.status).toBe(201);
    expect(created.body.item).toMatchObject({
      id: "C-2026-099",
      name: "Neue Bauherrschaft"
    });

    const fetched = await request(app).get("/api/clients/C-2026-099");

    expect(fetched.status).toBe(200);
    expect(fetched.body.item).toMatchObject({
      id: "C-2026-099",
      name: "Neue Bauherrschaft"
    });
  });

  it("rejects duplicate resource ids", async () => {
    const response = await request(app)
      .post("/api/clients")
      .send({
        id: "C-2026-009",
        createdDate: "2026-05-20",
        name: "Duplicate",
        clientType: "private",
        language: "DE",
        source: "manual"
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: "duplicate_id",
      message: "clients record C-2026-009 already exists"
    });
  });

  it("validates lead status updates", async () => {
    const response = await request(app)
      .patch("/api/leads/L-2026-014")
      .send({ status: "sent_to_mars" });

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: "invalid_enum",
      message:
        "status must be one of: new, needs_info, kp_manual, kp_draft_created, kp_review, kp_sent, followup_due, thinking, contract_requested, won, lost, archived"
    });
  });

  it("returns related client names after lead updates", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp).patch("/api/leads/L-2026-016").send({ urgency: "high" });

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "L-2026-016",
      clientName: "Fam. Ivanov",
      urgency: "high"
    });
  });

  it("validates lead client relationships", async () => {
    const response = await request(app)
      .post("/api/leads")
      .send({
        id: "L-2026-099",
        clientId: "C-2026-404",
        createdDate: "2026-05-20",
        temperature: "warm",
        requestType: "efh_standard",
        urgency: "medium",
        isStandard: true,
        status: "new",
        outcome: "unknown"
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: "invalid_relationship",
      message: "clientId must reference an existing clients record"
    });
  });

  it("generates a KP draft document from a priced standard lead", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T09:15:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/leads/L-2026-014/generate-kp").send();
    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "DOC-KP-DRAFT-L-2026-014-2026-05-20",
      documentStatus: "draft",
      documentType: "honorarangebot",
      leadId: "L-2026-014",
      amountNetEur: 8380,
      amountGrossEur: 9970
    });
    expect(response.body.lead).toMatchObject({
      id: "L-2026-014",
      status: "kp_draft_created"
    });
    expect(related.body.documents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "DOC-KP-DRAFT-L-2026-014-2026-05-20",
          documentStatus: "draft"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("previews standard lead pricing before KP generation", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp).get("/api/leads/L-2026-014/price-preview");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      leadId: "L-2026-014",
      priceRowId: "PRICE-2026-010",
      bgfM2: 145,
      amountNetEur: 8380,
      amountGrossEur: 9970,
      canGenerateKp: true
    });
  });

  it("creates manual lead intake with raw input and reply language", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/leads").send({
      id: "L-2026-777",
      clientId: "C-2026-009",
      createdDate: "2026-05-20",
      temperature: "warm",
      requestType: "efh_standard",
      urgency: "medium",
      bgfM2: 160,
      isStandard: true,
      status: "new",
      outcome: "unknown",
      projectAddress: "Rosenheim",
      missingData: "Plot number",
      rawInput: "WhatsApp: We need LP1-4 for a house near Rosenheim.",
      preferredLanguage: "EN",
      detectedLanguage: "EN",
      replyLanguage: "EN"
    });

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "L-2026-777",
      rawInput: expect.stringContaining("WhatsApp"),
      preferredLanguage: "EN",
      detectedLanguage: "EN",
      replyLanguage: "EN",
      missingData: "Plot number"
    });
  });

  it("registers an existing KP document before sending it", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:30:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/leads/L-2026-016/register-kp").send({
      title: "Manual KP Fam. Ivanov",
      fileLink: "drive://offers/manual-ivanov.pdf",
      amountNetEur: 9100,
      amountGrossEur: 10829,
      language: "RU"
    });
    const related = await request(isolatedApp).get("/api/leads/L-2026-016/related");

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "DOC-KP-REGISTERED-L-2026-016-2026-05-20",
      documentStatus: "draft",
      documentType: "honorarangebot",
      leadId: "L-2026-016",
      title: "Manual KP Fam. Ivanov",
      fileLink: "drive://offers/manual-ivanov.pdf",
      amountNetEur: 9100,
      amountGrossEur: 10829,
      language: "RU"
    });
    expect(response.body.lead).toMatchObject({
      id: "L-2026-016",
      status: "kp_draft_created"
    });
    expect(related.body.documents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "DOC-KP-REGISTERED-L-2026-016-2026-05-20",
          documentStatus: "draft"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("creates a missing-information request task for lead intake", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T12:30:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/leads/L-2026-016/request-info").send({
      summary: "Please clarify plot address and desired scope."
    });
    const related = await request(isolatedApp).get("/api/leads/L-2026-016/related");

    expect(response.status).toBe(201);
    expect(response.body.lead).toMatchObject({
      id: "L-2026-016",
      status: "needs_info",
      followupDate: "2026-05-22"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-MISSING-INFO-L-2026-016-2026-05-22",
      taskType: "manual_review",
      dueDate: "2026-05-22",
      sourceWorkflow: "L01"
    });
    expect(response.body.activity).toMatchObject({
      subject: "Missing information requested",
      sourceWorkflow: "L01"
    });
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-MISSING-INFO-L-2026-016-2026-05-22"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("marks a generated KP draft as sent through the lead workflow action", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T11:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/leads/L-2026-016/generate-kp").send();
    const response = await request(isolatedApp).post("/api/leads/L-2026-016/send-kp").send({ channel: "whatsapp" });
    const related = await request(isolatedApp).get("/api/leads/L-2026-016/related");

    expect(response.status).toBe(200);
    expect(response.body.lead).toMatchObject({
      id: "L-2026-016",
      status: "kp_sent",
      followupDate: "2026-05-27"
    });
    expect(response.body.document).toMatchObject({
      documentStatus: "sent",
      leadId: "L-2026-016"
    });
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-FOLLOW-UP-L-2026-016-2026-05-27",
          sourceWorkflow: "L01"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("creates a follow-up task and activity when a lead KP is marked sent", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    const updated = await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "kp_sent" });
    const related = await request(isolatedApp).get("/api/leads/L-2026-016/related");

    expect(updated.status).toBe(200);
    expect(updated.body.item).toMatchObject({
      id: "L-2026-016",
      status: "kp_sent",
      followupDate: "2026-05-27"
    });
    expect(related.body.activities).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          subject: "KP sent",
          summary: "Marked as sent. Follow-up task created for 7 days later."
        })
      ])
    );
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dueDate: "2026-05-27",
          taskType: "follow_up",
          title: "Follow up Fam. Ivanov"
        })
      ])
    );
    expect(related.body.documents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "DOC-KP-SENT-L-2026-016-2026-05-20",
          documentDate: "2026-05-20",
          documentStatus: "sent",
          documentType: "honorarangebot",
          leadId: "L-2026-016",
          title: "Angebot LP1-4 Fam. Ivanov"
        })
      ])
    );
  });

  it("does not duplicate the KP sent workflow when the lead is already marked sent", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    const updated = await request(isolatedApp).patch("/api/leads/L-2026-014").send({ status: "kp_sent" });
    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");

    expect(updated.status).toBe(200);
    expect(related.body.tasks.filter((task: { id: string }) => task.id.startsWith("TASK-FOLLOW-UP-"))).toHaveLength(0);
    expect(related.body.activities.filter((activity: { id: string }) => activity.id.startsWith("ACT-KP-SENT-"))).toHaveLength(0);
  });

  it("completes follow-up tasks and records the lead outcome", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    const completed = await request(isolatedApp)
      .post("/api/tasks/TASK-2026-001/complete")
      .send({ outcome: "thinking", summary: "Client needs the weekend to decide." });
    const lead = await request(isolatedApp).get("/api/leads/L-2026-014");
    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");

    expect(completed.status).toBe(200);
    expect(completed.body.task).toMatchObject({
      id: "TASK-2026-001",
      status: "done",
      completedAt: "2026-05-20T10:00:00.000Z"
    });
    expect(lead.body.item).toMatchObject({
      id: "L-2026-014",
      outcome: "thinking",
      status: "thinking"
    });
    expect(related.body.activities).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "ACT-TASK-COMPLETE-TASK-2026-001",
          activityType: "followup",
          leadId: "L-2026-014",
          subject: "Follow-up completed",
          summary: "Client needs the weekend to decide."
        })
      ])
    );
  });

  it("filters tasks by status and due date", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp)
      .post("/api/tasks")
      .send({
        id: "TASK-2026-900",
        createdAt: "2026-05-19T09:00:00.000Z",
        dueDate: "2026-05-21",
        owner: "Katya",
        relatedEntityType: "lead",
        relatedEntityId: "L-2026-014",
        clientId: "C-2026-009",
        leadId: "L-2026-014",
        taskType: "manual_review",
        priority: "medium",
        title: "Review imported lead",
        description: "Check imported JSON fields.",
        sourceWorkflow: "import",
        status: "done"
      });

    const open = await request(isolatedApp).get("/api/tasks?status=open");
    const dueToday = await request(isolatedApp).get("/api/tasks?dueDate=2026-05-20");

    expect(open.status).toBe(200);
    expect(open.body.items.map((task: { id: string }) => task.id)).toEqual(["TASK-2026-001"]);
    expect(open.body.meta.total).toBe(1);
    expect(dueToday.body.items.map((task: { id: string }) => task.id)).toEqual(["TASK-2026-001"]);
  });

  it("sorts tasks by due date and priority", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp)
      .post("/api/tasks")
      .send({
        id: "TASK-2026-901",
        createdAt: "2026-05-19T09:00:00.000Z",
        dueDate: "2026-05-19",
        owner: "Katya",
        relatedEntityType: "lead",
        relatedEntityId: "L-2026-014",
        clientId: "C-2026-009",
        leadId: "L-2026-014",
        taskType: "manual_review",
        priority: "medium",
        title: "Review imported lead",
        description: "Check imported JSON fields.",
        sourceWorkflow: "import",
        status: "open"
      });
    await request(isolatedApp)
      .post("/api/tasks")
      .send({
        id: "TASK-2026-902",
        createdAt: "2026-05-19T09:30:00.000Z",
        dueDate: "2026-05-22",
        owner: "Katya",
        relatedEntityType: "lead",
        relatedEntityId: "L-2026-014",
        clientId: "C-2026-009",
        leadId: "L-2026-014",
        taskType: "manual_review",
        priority: "urgent",
        title: "Escalate imported lead",
        description: "Escalate urgent imported lead.",
        sourceWorkflow: "import",
        status: "open"
      });

    const byDueDate = await request(isolatedApp).get("/api/tasks?status=open&sort=dueDate");
    const byPriority = await request(isolatedApp).get("/api/tasks?status=open&sort=priority");

    expect(byDueDate.body.items.map((task: { id: string }) => task.id)).toEqual(["TASK-2026-901", "TASK-2026-001", "TASK-2026-902"]);
    expect(byPriority.body.items.map((task: { id: string }) => task.id)).toEqual(["TASK-2026-902", "TASK-2026-001", "TASK-2026-901"]);
  });

  it("creates a draft project when a lead is marked won", async () => {
    const isolatedApp = createApp();

    const updated = await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    const related = await request(isolatedApp).get("/api/leads/L-2026-016/related");

    expect(updated.status).toBe(200);
    expect(updated.body.item).toMatchObject({
      id: "L-2026-016",
      status: "won",
      outcome: "contract",
      projectId: "P-L-2026-016"
    });
    expect(related.body.projects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "P-L-2026-016",
          leadId: "L-2026-016",
          projectName: "Fam. Ivanov project",
          status: "draft"
        })
      ])
    );
    expect(related.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-PROJECT-SETUP-P-L-2026-016",
          projectId: "P-L-2026-016",
          taskType: "create_project_workspace",
          sourceWorkflow: "L03",
          title: "Set up project workspace: Fam. Ivanov project"
        })
      ])
    );
  });

  it("saves project workspace links and advances the setup checklist", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    const response = await request(isolatedApp).post("/api/projects/P-L-2026-016/workspace-links").send({
      driveLink: "https://drive.example/project",
      telegramLink: "https://t.me/project",
      hubstaffLink: "https://hubstaff.example/project"
    });
    const project = await request(isolatedApp).get("/api/projects/P-L-2026-016");
    const tasks = await request(isolatedApp).get("/api/tasks?projectId=P-L-2026-016&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({
      id: "P-L-2026-016",
      driveLink: "https://drive.example/project",
      telegramLink: "https://t.me/project",
      hubstaffLink: "https://hubstaff.example/project",
      currentPhase: "workspace_setup"
    });
    expect(project.body.item).toMatchObject({
      workspaceChecklist: "0 open setup tasks"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-PROJECT-SETUP-P-L-2026-016",
          status: "done"
        })
      ])
    );
  });

  it("returns project workspace readiness with required links, team roles, and setup tasks", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    await request(isolatedApp).post("/api/projects/P-L-2026-016/workspace-links").send({
      driveLink: "https://drive.example/project",
      telegramLink: "https://t.me/project",
      hubstaffLink: "https://hubstaff.example/project"
    });
    await request(isolatedApp).post("/api/projects/P-L-2026-016/team-members").send({
      personName: "Katya Reyzbikh",
      role: "main_architect",
      email: "katya@example.com"
    });

    const response = await request(isolatedApp).get("/api/projects/P-L-2026-016/workspace-readiness");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      projectId: "P-L-2026-016",
      ready: false,
      requiredLinks: [
        { field: "driveLink", complete: true },
        { field: "telegramLink", complete: true },
        { field: "whatsappLink", complete: false },
        { field: "hubstaffLink", complete: true },
        { field: "analysisLink", complete: false }
      ],
      teamRoles: [{ role: "main_architect", assigned: true }],
      openSetupTasks: 0,
      checklist: "3 of 5 links, 1 roles, 0 open setup tasks"
    });
  });

  it("marks project workspace ready when every required link and lead role exists", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    await request(isolatedApp).post("/api/projects/P-L-2026-016/workspace-links").send({
      driveLink: "https://drive.example/project",
      telegramLink: "https://t.me/project",
      whatsappLink: "https://wa.me/491700000000",
      hubstaffLink: "https://hubstaff.example/project",
      analysisLink: "https://analysis.example/project"
    });
    await request(isolatedApp).post("/api/projects/P-L-2026-016/team-members").send({
      personName: "Katya Reyzbikh",
      role: "main_architect",
      email: "katya@example.com"
    });

    const response = await request(isolatedApp).get("/api/projects/P-L-2026-016/workspace-readiness");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      projectId: "P-L-2026-016",
      ready: true,
      requiredLinks: [
        { field: "driveLink", complete: true },
        { field: "telegramLink", complete: true },
        { field: "whatsappLink", complete: true },
        { field: "hubstaffLink", complete: true },
        { field: "analysisLink", complete: true }
      ],
      teamRoles: [{ role: "main_architect", assigned: true }],
      openSetupTasks: 0,
      checklist: "5 of 5 links, 1 roles, 0 open setup tasks"
    });
  });

  it("assigns a project team role and records the onboarding activity", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T12:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).patch("/api/leads/L-2026-016").send({ status: "won" });
    const response = await request(isolatedApp).post("/api/projects/P-L-2026-016/team-members").send({
      personName: "Katya Reyzbikh",
      role: "main_architect",
      email: "katya@example.com"
    });
    const team = await request(isolatedApp).get("/api/project-team-members?projectId=P-L-2026-016&limit=100");
    const activities = await request(isolatedApp).get("/api/activities?projectId=P-L-2026-016&limit=100");

    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({
      id: "PT-P-L-2026-016-main_architect",
      projectId: "P-L-2026-016",
      personName: "Katya Reyzbikh",
      role: "main_architect",
      activeFrom: "2026-05-20"
    });
    expect(response.body.project).toMatchObject({
      id: "P-L-2026-016",
      currentPhase: "client_onboarding"
    });
    expect(team.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "PT-P-L-2026-016-main_architect"
        })
      ])
    );
    expect(activities.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          subject: "Project role assigned",
          sourceWorkflow: "L03"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("does not duplicate projects when a lead is already won", async () => {
    const isolatedApp = createApp();

    const updated = await request(isolatedApp).patch("/api/leads/L-2026-014").send({ status: "won" });
    const related = await request(isolatedApp).get("/api/leads/L-2026-014/related");

    expect(updated.status).toBe(200);
    expect(updated.body.item).toMatchObject({
      id: "L-2026-014",
      projectId: "P-2026-004"
    });
    expect(related.body.projects.map((project: { id: string }) => project.id)).toEqual(["P-2026-004"]);
  });

  it("converts an interested cold target into a client and lead", async () => {
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/cold-targets/T-2026-001/convert").send();

    expect(response.status).toBe(201);
    expect(response.body.client).toMatchObject({
      id: "C-T-2026-001",
      name: "Projektbau Chiemgau GmbH",
      clientType: "bautraeger",
      source: "cold_outreach"
    });
    expect(response.body.lead).toMatchObject({
      id: "L-T-2026-001",
      clientId: "C-T-2026-001",
      requestType: "bautraeger_mfh",
      status: "new"
    });

    const target = await request(isolatedApp).get("/api/cold-targets/T-2026-001");
    expect(target.body.item).toMatchObject({
      id: "T-2026-001",
      outcome: "responded_interested"
    });
  });

  it("reuses an existing client and lead when converting the same cold target again", async () => {
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/cold-targets/T-2026-001/convert").send();
    const repeated = await request(isolatedApp).post("/api/cold-targets/T-2026-001/convert").send();
    const clients = await request(isolatedApp).get("/api/clients?limit=100");
    const leads = await request(isolatedApp).get("/api/leads?limit=100");

    expect(repeated.status).toBe(200);
    expect(repeated.body.client).toMatchObject({ id: "C-T-2026-001" });
    expect(repeated.body.lead).toMatchObject({ id: "L-T-2026-001" });
    expect(clients.body.items.filter((client: { id: string }) => client.id === "C-T-2026-001")).toHaveLength(1);
    expect(leads.body.items.filter((lead: { id: string }) => lead.id === "L-T-2026-001")).toHaveLength(1);
  });

  it("logs a conversion activity and qualification task for converted cold targets", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/cold-targets/T-2026-001/convert").send();
    const activities = await request(isolatedApp).get("/api/activities?limit=100");
    const tasks = await request(isolatedApp).get("/api/tasks?limit=100");

    expect(activities.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "ACT-COLD-CONVERT-T-2026-001",
          targetId: "T-2026-001",
          leadId: "L-T-2026-001",
          subject: "Cold target converted"
        })
      ])
    );
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-QUALIFY-T-2026-001",
          dueDate: "2026-05-21",
          leadId: "L-T-2026-001",
          title: "Qualify Projektbau Chiemgau GmbH"
        })
      ])
    );
  });

  it("logs a cold outreach touch and schedules the next cadence task", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp)
      .post("/api/cold-targets/T-2026-002/touch")
      .send({ channel: "email", summary: "First outreach email sent." });
    const activities = await request(isolatedApp).get("/api/activities?limit=100");
    const tasks = await request(isolatedApp).get("/api/tasks?limit=100");

    expect(response.status).toBe(200);
    expect(response.body.target).toMatchObject({
      id: "T-2026-002",
      currentTouch: 1,
      outcome: "contacted",
      nextTouchDate: "2026-05-27"
    });
    expect(activities.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "ACT-COLD-TOUCH-T-2026-002-1",
          targetId: "T-2026-002",
          channel: "email",
          subject: "Cold outreach touch 1"
        })
      ])
    );
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-COLD-NEXT-T-2026-002-1",
          dueDate: "2026-05-27",
          targetId: "T-2026-002",
          sourceWorkflow: "L02",
          title: "Next cold touch: Vario Wohnbau GmbH"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("filters cold targets by due cadence date", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T10:00:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/cold-targets/T-2026-002/touch").send({
      channel: "email",
      summary: "First outreach email sent."
    });

    const response = await request(isolatedApp).get("/api/cold-targets?dueBefore=2026-05-28");

    expect(response.status).toBe(200);
    expect(response.body.items.map((target: { id: string }) => target.id)).toEqual(["T-2026-002"]);

    vi.useRealTimers();
  });

  it("records a cold target response outcome without creating another cadence task", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T13:00:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/cold-targets/T-2026-002/response").send({
      outcome: "responded_later",
      summary: "Asked to reconnect after summer."
    });
    const target = await request(isolatedApp).get("/api/cold-targets/T-2026-002");
    const tasks = await request(isolatedApp).get("/api/tasks?targetId=T-2026-002&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.target).toMatchObject({
      id: "T-2026-002",
      outcome: "responded_later",
      nextTouchDate: "2026-08-18"
    });
    expect(target.body.item).toMatchObject({
      outcome: "responded_later"
    });
    expect(response.body.activity).toMatchObject({
      id: "ACT-COLD-RESPONSE-T-2026-002-2026-05-20",
      subject: "Cold outreach response",
      sourceWorkflow: "L02"
    });
    expect(tasks.body.items.filter((task: { id: string }) => task.id.startsWith("TASK-COLD-NEXT-T-2026-002"))).toHaveLength(0);

    vi.useRealTimers();
  });

  it("creates a conversion review task when a cold target responds interested", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T14:00:00.000Z"));
    const isolatedApp = createApp();

    const response = await request(isolatedApp).post("/api/cold-targets/T-2026-002/response").send({
      outcome: "responded_interested",
      summary: "Asked for a call about LP1-4 support."
    });
    const tasks = await request(isolatedApp).get("/api/tasks?targetId=T-2026-002&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.target).toMatchObject({
      id: "T-2026-002",
      outcome: "responded_interested"
    });
    expect(response.body.task).toMatchObject({
      id: "TASK-COLD-CONVERT-T-2026-002",
      taskType: "manual_review",
      dueDate: "2026-05-21",
      sourceWorkflow: "L02",
      status: "open"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-COLD-CONVERT-T-2026-002",
          status: "open"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("closes open cadence tasks when a cold response is classified as not fit", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T13:30:00.000Z"));
    const isolatedApp = createApp();

    await request(isolatedApp).post("/api/cold-targets/T-2026-002/touch").send({
      channel: "email",
      summary: "First outreach email sent."
    });
    const response = await request(isolatedApp).post("/api/cold-targets/T-2026-002/response").send({
      outcome: "not_fit",
      summary: "They only do turnkey packages internally."
    });
    const tasks = await request(isolatedApp).get("/api/tasks?targetId=T-2026-002&limit=100");

    expect(response.status).toBe(200);
    expect(response.body.target).toMatchObject({
      id: "T-2026-002",
      outcome: "not_fit"
    });
    expect(tasks.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "TASK-COLD-NEXT-T-2026-002-1",
          status: "cancelled"
        })
      ])
    );

    vi.useRealTimers();
  });

  it("returns 404 for missing records", async () => {
    const response = await request(app).get("/api/projects/P-2026-404");

    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({
      code: "not_found",
      message: "projects record P-2026-404 was not found"
    });
  });

  it("deletes a task", async () => {
    const deleted = await request(app).delete("/api/tasks/TASK-2026-001");

    expect(deleted.status).toBe(204);

    const fetched = await request(app).get("/api/tasks/TASK-2026-001");

    expect(fetched.status).toBe(404);
  });
});
