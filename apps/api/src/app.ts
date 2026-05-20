import cors from "cors";
import express from "express";
import { crmResources, validateResourceInput, type CrmResourceDefinition } from "./crm-resources";
import { createCrmStore, type CrmRecord, type CrmStore, type ResourceName } from "./crm-store";
import { createHttpError, sendHttpError, type HttpError } from "./http-errors";
import {
  createActionPlanDraftFromPrompt,
  createOpenAiActionPlanParserClient,
  type OpenAiActionPlanParserClient
} from "./integrations/openai-action-plan-parser";

type AppOptions = {
  actionPlanParserClient?: OpenAiActionPlanParserClient;
  now?: () => Date;
};

function isHttpError(result: unknown): result is HttpError {
  return Boolean(result && typeof result === "object" && "code" in result && "message" in result && typeof (result as HttpError).status === "number");
}

function requestBodyToRecord(body: unknown): CrmRecord | HttpError {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return createHttpError(400, "invalid_body", "request body must be a JSON object");
  }

  return body as CrmRecord;
}

function withClientName(store: CrmStore, lead: CrmRecord): CrmRecord {
  const clientsById = new Map(store.list("clients").map((client) => [client.id, client]));
  const client = typeof lead.clientId === "string" ? clientsById.get(lead.clientId) : undefined;

  return {
    ...lead,
    clientName: client?.name ?? "Unknown client",
    clientLanguage: client?.language ?? "unknown",
    clientNotes: client?.notes ?? ""
  };
}

function requestBodyToObject(body: unknown): Record<string, unknown> | HttpError {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return createHttpError(400, "invalid_body", "request body must be a JSON object");
  }

  return body as Record<string, unknown>;
}

function createTimestampId(date: Date): string {
  return date.toISOString().replace(/\D/g, "").slice(0, 14);
}

function createActionPlanId(leadId: string, date: Date): string {
  return `AP-${leadId}-${createTimestampId(date)}`;
}

function createResearchNoteId(leadId: string, date: Date): string {
  return `RN-${leadId}-${createTimestampId(date)}`;
}

function createPromptTaskId(leadId: string, date: Date): string {
  return `TASK-PROMPT-${leadId}-${createTimestampId(date)}`;
}

function createPromptPlaybookId(date: Date): string {
  return `PB-PROMPT-${createTimestampId(date)}`;
}

function createDefaultActionPlanParserClient(): OpenAiActionPlanParserClient {
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey) {
    return createOpenAiActionPlanParserClient({
      apiKey,
      model: process.env.OPENAI_ACTION_PLAN_MODEL ?? "gpt-4.1-mini"
    });
  }

  return {
    async parseActionPlan(input) {
      return {
        objective: "Review-first custom outreach plan",
        steps: ["Turn the prompt into a tailored draft", "Schedule a human review", "Create a follow-up checkpoint"],
        schedule: "Manual review before any send; follow up in 3 days",
        draftMessage: input.prompt
      };
    }
  };
}

function createAssistedResearchNote(lead: CrmRecord, input: Record<string, unknown>, now: Date): CrmRecord | HttpError {
  const brief = typeof input.brief === "string" ? input.brief.trim() : "";

  if (!brief) {
    return createHttpError(400, "invalid_body", "brief must be a non-empty string");
  }

  if (typeof lead.clientId !== "string") {
    return createHttpError(422, "missing_relationship", `lead ${lead.id} does not have a clientId`);
  }

  const source = typeof input.source === "string" && input.source.trim() ? input.source.trim() : "manual";
  const sourceUrl = typeof input.sourceUrl === "string" && input.sourceUrl.trim() ? input.sourceUrl.trim() : undefined;

  return {
    id: createResearchNoteId(String(lead.id), now),
    createdAt: now.toISOString(),
    leadId: String(lead.id),
    clientId: lead.clientId,
    source,
    sourceUrl,
    signal: `Research request: ${brief}`,
    summary: sourceUrl
      ? `Review the provided public URL and extract only reliable context before using it in outreach.`
      : "Use existing CRM context and operator notes; no external browsing was performed.",
    suggestedHook: "Use this context carefully and mention it only after human review.",
    status: "draft"
  };
}

function createPlaybookDraftFromPrompt(input: Record<string, unknown>, now: Date): CrmRecord | HttpError {
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";

  if (!prompt) {
    return createHttpError(400, "invalid_body", "prompt must be a non-empty string");
  }

  return {
    id: createPromptPlaybookId(now),
    name: "Prompt workflow draft",
    objective: prompt,
    trigger: "Manual prompt-created workflow draft",
    steps:
      "Parse prompt; Identify trigger and stop conditions; Draft message or task template; Create review task; Require human approval before sending",
    templates: "Draft message; Review checklist; Stop-condition note",
    requiredData: "prompt, target entity, preferred language, public source URL when applicable",
    generatedOutputs: "draft playbook, draft message, review task, visible activity log",
    status: "draft",
    safetyMode: "review_required"
  };
}

function createTaskPlanFromPrompt(lead: CrmRecord, input: Record<string, unknown>, now: Date): { task: CrmRecord; activity: CrmRecord } | HttpError {
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";

  if (!prompt) {
    return createHttpError(400, "invalid_body", "prompt must be a non-empty string");
  }

  if (typeof lead.clientId !== "string") {
    return createHttpError(422, "missing_relationship", `lead ${lead.id} does not have a clientId`);
  }

  const createdAt = now.toISOString();
  const dueDate = typeof input.dueDate === "string" && input.dueDate.trim() ? input.dueDate.trim() : createdAt.slice(0, 10);
  const taskId = createPromptTaskId(String(lead.id), now);

  return {
    task: {
      id: taskId,
      createdAt,
      dueDate,
      owner: "Katya",
      relatedEntityType: "lead",
      relatedEntityId: lead.id,
      clientId: lead.clientId,
      leadId: lead.id,
      taskType: "manual_review",
      priority: lead.urgency ?? "medium",
      title: "Review prompt task plan",
      description: `Review-first task generated from prompt: ${prompt}`,
      sourceWorkflow: "PROMPT_TASK_PLAN",
      status: "open"
    },
    activity: {
      id: `ACT-${taskId}`,
      createdAt,
      activityDate: createdAt.slice(0, 10),
      relatedEntityType: "lead",
      relatedEntityId: lead.id,
      clientId: lead.clientId,
      leadId: lead.id,
      activityType: "system_note",
      direction: "system",
      channel: "system",
      subject: "Prompt task plan created",
      summary: `Created review task ${taskId} from prompt. No client-facing message was sent.`,
      owner: "Assistant"
    }
  };
}

function withClientNames(store: CrmStore) {
  return store.list("leads").map((lead) => withClientName(store, lead));
}

function queryValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function queryInteger(value: unknown, fallback: number): number {
  const parsed = Number(queryValue(value));
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function queryNumber(value: unknown): number | undefined {
  const parsed = Number(queryValue(value));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function leadSearchText(lead: CrmRecord): string {
  return [lead.id, lead.clientName, lead.requestType]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase();
}

function applyLeadListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const status = queryValue(query.status);
  const search = queryValue(query.search)?.toLocaleLowerCase();
  const sort = queryValue(query.sort);
  let result = items;

  if (status) {
    result = result.filter((lead) => lead.status === status);
  }

  if (search) {
    result = result.filter((lead) => leadSearchText(lead).includes(search));
  }

  if (sort === "client") {
    result = [...result].sort((left, right) => String(left.clientName ?? "").localeCompare(String(right.clientName ?? "")));
  } else if (sort === "status") {
    result = [...result].sort((left, right) => String(left.status ?? "").localeCompare(String(right.status ?? "")));
  } else if (sort === "newest") {
    result = [...result].sort((left, right) => String(right.id ?? "").localeCompare(String(left.id ?? "")));
  }

  return result;
}

function applyTaskListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const status = queryValue(query.status);
  const dueDate = queryValue(query.dueDate);
  const owner = queryValue(query.owner);
  const projectId = queryValue(query.projectId);
  const caseId = queryValue(query.caseId);
  const sort = queryValue(query.sort);
  let result = items;

  if (status) {
    result = result.filter((task) => task.status === status);
  }

  if (dueDate) {
    result = result.filter((task) => task.dueDate === dueDate);
  }

  if (owner) {
    result = result.filter((task) => task.owner === owner);
  }

  if (projectId) {
    result = result.filter((task) => task.projectId === projectId);
  }

  if (caseId) {
    result = result.filter((task) => task.caseId === caseId);
  }

  if (sort === "dueDate") {
    result = [...result].sort((left, right) => String(left.dueDate ?? "").localeCompare(String(right.dueDate ?? "")));
  } else if (sort === "priority") {
    const priorityRank: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    result = [...result].sort((left, right) => (priorityRank[String(left.priority)] ?? 99) - (priorityRank[String(right.priority)] ?? 99));
  }

  return result;
}

function applyDocumentListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const documentStatus = queryValue(query.documentStatus);
  const documentType = queryValue(query.documentType);
  const leadId = queryValue(query.leadId);
  let result = items;

  if (documentStatus) {
    result = result.filter((document) => document.documentStatus === documentStatus);
  }

  if (documentType) {
    result = result.filter((document) => document.documentType === documentType);
  }

  if (leadId) {
    result = result.filter((document) => document.leadId === leadId);
  }

  return result;
}

function applyContentListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const status = queryValue(query.status);
  const contentType = queryValue(query.contentType);
  const owner = queryValue(query.owner);
  let result = items;

  if (status) {
    result = result.filter((contentCase) => contentCase.status === status);
  }

  if (contentType) {
    result = result.filter((contentCase) => contentCase.contentType === contentType);
  }

  if (owner) {
    result = result.filter((contentCase) => contentCase.owner === owner);
  }

  return result;
}

function applyColdTargetListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const dueBefore = queryValue(query.dueBefore);
  let result = items;

  if (dueBefore) {
    result = result.filter((target) => typeof target.nextTouchDate === "string" && target.nextTouchDate < dueBefore);
  }

  return result;
}

function applyProjectTeamListQuery(items: CrmRecord[], query: express.Request["query"]) {
  const projectId = queryValue(query.projectId);
  let result = items;

  if (projectId) {
    result = result.filter((member) => member.projectId === projectId);
  }

  return result;
}

function applyPriceTableQuery(items: CrmRecord[], query: express.Request["query"]) {
  const year = queryNumber(query.year);
  const bgfM2 = queryNumber(query.bgfM2);
  let result = items;

  if (year !== undefined) {
    result = result.filter((row) => row.year === year);
  }

  if (bgfM2 !== undefined) {
    result = result.filter((row) => Number(row.bgfFrom) <= bgfM2 && bgfM2 <= Number(row.bgfTo));
  }

  return result;
}

function withProjectWorkspaceProgress(store: CrmStore) {
  const tasks = store.list("tasks");

  return store.list("projects").map((project) => {
    const openWorkspaceTasks = tasks.filter(
      (task) => task.projectId === project.id && task.taskType === "create_project_workspace" && task.status !== "done" && task.status !== "cancelled"
    ).length;

    return {
      ...project,
      openWorkspaceTasks,
      workspaceChecklist: openWorkspaceTasks === 1 ? "1 open setup task" : `${openWorkspaceTasks} open setup tasks`
    };
  });
}

function listResourceItems(store: CrmStore, definition: CrmResourceDefinition, query: express.Request["query"]) {
  if (definition.name === "leads") {
    return applyLeadListQuery(withClientNames(store), query);
  }

  if (definition.name === "tasks") {
    return applyTaskListQuery(store.list("tasks"), query);
  }

  if (definition.name === "projects") {
    return withProjectWorkspaceProgress(store);
  }

  if (definition.name === "documents") {
    return applyDocumentListQuery(store.list("documents"), query);
  }

  if (definition.name === "content") {
    return applyContentListQuery(store.list("content"), query);
  }

  if (definition.name === "project-team-members") {
    return applyProjectTeamListQuery(store.list("project-team-members"), query);
  }

  if (definition.name === "price-table") {
    return applyPriceTableQuery(store.list("price-table"), query);
  }

  if (definition.name === "cold-targets") {
    return applyColdTargetListQuery(store.list("cold-targets"), query);
  }

  return store.list(definition.name);
}

function paginateList(items: CrmRecord[], query: express.Request["query"]) {
  const total = items.length;
  const offset = queryInteger(query.offset, 0);
  const limit = queryInteger(query.limit, total);

  return {
    items: items.slice(offset, offset + limit),
    meta: {
      total,
      limit,
      offset
    }
  };
}

const leadCsvColumns = ["id", "clientName", "status", "requestType", "urgency", "bgfM2", "followupDate"] as const;
const taskCsvColumns = ["id", "title", "status", "dueDate", "priority", "owner", "leadId", "projectId", "targetId"] as const;
const documentCsvColumns = ["id", "title", "documentStatus", "documentType", "documentDate", "owner", "leadId", "projectId", "amountNetEur"] as const;
const contentCsvColumns = ["id", "coreIdea", "status", "contentType", "caseDate", "owner", "projectId", "leadId", "recommendedChannels"] as const;

function csvValue(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function createLeadCsv(items: CrmRecord[]): string {
  return [
    leadCsvColumns.join(","),
    ...items.map((lead) => leadCsvColumns.map((column) => csvValue(lead[column])).join(","))
  ].join("\n");
}

function createTaskCsv(items: CrmRecord[]): string {
  return [
    taskCsvColumns.join(","),
    ...items.map((task) => taskCsvColumns.map((column) => csvValue(task[column])).join(","))
  ].join("\n");
}

function createDocumentCsv(items: CrmRecord[]): string {
  return [
    documentCsvColumns.join(","),
    ...items.map((document) => documentCsvColumns.map((column) => csvValue(document[column])).join(","))
  ].join("\n");
}

function createContentCsv(items: CrmRecord[]): string {
  return [
    contentCsvColumns.join(","),
    ...items.map((contentCase) => contentCsvColumns.map((column) => csvValue(contentCase[column])).join(","))
  ].join("\n");
}

type ImportResourceSummary = {
  created: number;
  skipped: number;
  errors: number;
};

type ImportError = {
  resource: ResourceName | string;
  id?: string;
  message: string;
};

function isCrmRecord(value: unknown): value is CrmRecord {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function resourceExists(resourceName: string): resourceName is ResourceName {
  return crmResources.some((resource) => resource.name === resourceName);
}

function createEmptyImportSummary(): ImportResourceSummary {
  return { created: 0, skipped: 0, errors: 0 };
}

function runImport(store: CrmStore, body: unknown) {
  const input = requestBodyToObject(body);

  if (isHttpError(input)) {
    return input;
  }

  const resources = input.resources;

  if (!resources || typeof resources !== "object" || Array.isArray(resources)) {
    return createHttpError(400, "invalid_body", "resources must be a JSON object");
  }

  const dryRun = input.dryRun !== false;
  const summary: Record<string, ImportResourceSummary> = {};
  const errors: ImportError[] = [];
  const stagedIds = new Map<ResourceName, Set<string>>();
  const recordsToCreate: Array<{ resource: ResourceName; record: CrmRecord }> = [];

  for (const definition of crmResources) {
    const records = (resources as Record<string, unknown>)[definition.name];

    if (records === undefined) {
      continue;
    }

    const resourceSummary = createEmptyImportSummary();
    summary[definition.name] = resourceSummary;

    if (!Array.isArray(records)) {
      resourceSummary.errors += 1;
      errors.push({ resource: definition.name, message: `${definition.name} must be an array` });
      continue;
    }

    for (const record of records) {
      if (!isCrmRecord(record)) {
        resourceSummary.errors += 1;
        errors.push({ resource: definition.name, message: `${definition.name} import rows must be objects` });
        continue;
      }

      if (!record.id || typeof record.id !== "string") {
        resourceSummary.errors += 1;
        errors.push({ resource: definition.name, message: "id is required" });
        continue;
      }

      const importedIds = stagedIds.get(definition.name) ?? new Set<string>();

      if (store.has(definition.name, record.id) || importedIds.has(record.id)) {
        resourceSummary.skipped += 1;
        continue;
      }

      const validationError = validateResourceInput(definition, store, record, (resource, id) => {
        return store.has(resource, id) || Boolean(stagedIds.get(resource)?.has(id));
      });

      if (validationError) {
        resourceSummary.errors += 1;
        errors.push({ resource: definition.name, id: record.id, message: validationError.message });
        continue;
      }

      resourceSummary.created += 1;
      importedIds.add(record.id);
      stagedIds.set(definition.name, importedIds);
      recordsToCreate.push({ resource: definition.name, record });
    }
  }

  for (const resourceName of Object.keys(resources)) {
    if (!resourceExists(resourceName)) {
      errors.push({ resource: resourceName, message: `Unknown import resource: ${resourceName}` });
    }
  }

  if (!dryRun && errors.length === 0) {
    for (const item of recordsToCreate) {
      store.create(item.resource, item.record);
    }
  }

  return {
    dryRun,
    created: Object.values(summary).reduce((total, resource) => total + resource.created, 0),
    skipped: Object.values(summary).reduce((total, resource) => total + resource.skipped, 0),
    errors,
    resources: summary
  };
}

function recordsByLeadId(
  store: CrmStore,
  resourceName: "activities" | "tasks" | "documents" | "projects" | "research-notes" | "action-plans" | "scheduled-actions",
  leadId: string
) {
  return store.list(resourceName).filter((record) => record.leadId === leadId || record.relatedEntityId === leadId);
}

function datePlusDays(date: Date, days: number): string {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function createLeadKpSentWorkflowRecords(store: CrmStore, lead: CrmRecord, now = new Date(), channel = "system"): CrmRecord {
  const leadWithClient = withClientName(store, lead);
  const today = now;
  const followupDate = typeof lead.followupDate === "string" ? lead.followupDate : datePlusDays(today, 7);
  const clientName = typeof leadWithClient.clientName === "string" ? leadWithClient.clientName : "Unknown client";
  const suffix = `${lead.id}-${followupDate}`;
  const documentSuffix = `${lead.id}-${today.toISOString().slice(0, 10)}`;

  store.create("activities", {
    id: `ACT-KP-SENT-${suffix}`,
    createdAt: today.toISOString(),
    activityDate: today.toISOString().slice(0, 10),
    relatedEntityType: "lead",
    relatedEntityId: lead.id,
    clientId: lead.clientId,
    leadId: lead.id,
    activityType: "document_sent",
    direction: "outbound",
    channel,
    subject: "KP sent",
    summary: "Marked as sent. Follow-up task created for 7 days later.",
    owner: "Katya"
  });

  store.create("tasks", {
    id: `TASK-FOLLOW-UP-${suffix}`,
    createdAt: today.toISOString(),
    dueDate: followupDate,
    owner: "Katya",
    relatedEntityType: "lead",
    relatedEntityId: lead.id,
    clientId: lead.clientId,
    leadId: lead.id,
    taskType: "follow_up",
    priority: lead.urgency ?? "medium",
    title: `Follow up ${clientName}`,
    description: "Check whether they want to proceed after KP.",
    sourceWorkflow: "L01",
    status: "open"
  });

  store.create("documents", {
    id: `DOC-KP-SENT-${documentSuffix}`,
    createdAt: today.toISOString(),
    documentDate: today.toISOString().slice(0, 10),
    documentType: "honorarangebot",
    documentStatus: "sent",
    title: `Angebot LP1-4 ${clientName}`,
    clientId: lead.clientId,
    leadId: lead.id,
    templateSource: "KP_Template_LP1-4",
    fileLink: `docs://offers/DOC-KP-SENT-${documentSuffix}`,
    version: "v1",
    language: "DE",
    owner: "Katya"
  });

  return {
    ...lead,
    followupDate
  };
}

function generateLeadKpDraft(store: CrmStore, lead: CrmRecord, now: Date) {
  const bgfM2 = typeof lead.bgfM2 === "number" ? lead.bgfM2 : undefined;
  const priceRow = bgfM2
    ? store.list("price-table").find((row) => typeof row.bgfFrom === "number" && typeof row.bgfTo === "number" && row.bgfFrom <= bgfM2 && bgfM2 <= row.bgfTo)
    : undefined;

  if (!priceRow) {
    return createHttpError(422, "price_not_found", `No price-table row matches lead ${lead.id}`);
  }

  const leadWithClient = withClientName(store, lead);
  const clientName = typeof leadWithClient.clientName === "string" ? leadWithClient.clientName : "Unknown client";
  const date = now.toISOString().slice(0, 10);
  const documentId = `DOC-KP-DRAFT-${lead.id}-${date}`;
  const existing = store.get("documents", documentId);
  const item =
    existing ??
    store.create("documents", {
      id: documentId,
      createdAt: now.toISOString(),
      documentDate: date,
      documentType: "honorarangebot",
      documentStatus: "draft",
      title: `Angebot LP1-4 ${clientName}`,
      clientId: lead.clientId,
      leadId: lead.id,
      templateSource: "KP_Template_LP1-4",
      fileLink: `docs://offers/${documentId}`,
      version: "draft",
      language: lead.replyLanguage ?? lead.preferredLanguage ?? "DE",
      amountNetEur: priceRow.totalNetEur,
      amountGrossEur: priceRow.totalGrossEur,
      owner: "Katya"
    });

  if (isHttpError(item)) {
    return item;
  }

  const updatedLead = store.update("leads", String(lead.id), { ...lead, status: "kp_draft_created" });

  if (isHttpError(updatedLead)) {
    return updatedLead;
  }

  return { item, lead: withClientName(store, updatedLead) };
}

function createLeadPricePreview(store: CrmStore, lead: CrmRecord) {
  const bgfM2 = typeof lead.bgfM2 === "number" ? lead.bgfM2 : undefined;
  const priceRow = bgfM2
    ? store.list("price-table").find((row) => typeof row.bgfFrom === "number" && typeof row.bgfTo === "number" && row.bgfFrom <= bgfM2 && bgfM2 <= row.bgfTo)
    : undefined;

  if (!priceRow) {
    return {
      leadId: lead.id,
      bgfM2,
      canGenerateKp: false,
      reason: "No matching price-table row"
    };
  }

  return {
    leadId: lead.id,
    priceRowId: priceRow.id,
    bgfM2,
    amountNetEur: priceRow.totalNetEur,
    amountGrossEur: priceRow.totalGrossEur,
    canGenerateKp: true
  };
}

function registerLeadKpDocument(store: CrmStore, lead: CrmRecord, input: CrmRecord, now: Date) {
  const leadWithClient = withClientName(store, lead);
  const clientName = typeof leadWithClient.clientName === "string" ? leadWithClient.clientName : "Unknown client";
  const date = now.toISOString().slice(0, 10);
  const documentId = `DOC-KP-REGISTERED-${lead.id}-${date}`;
  const title = typeof input.title === "string" && input.title.trim() ? input.title.trim() : `Angebot LP1-4 ${clientName}`;
  const fileLink = typeof input.fileLink === "string" && input.fileLink.trim() ? input.fileLink.trim() : `docs://offers/${documentId}`;
  const language =
    typeof input.language === "string" && input.language.trim()
      ? input.language.trim()
      : lead.replyLanguage ?? lead.preferredLanguage ?? "DE";

  const item =
    store.get("documents", documentId) ??
    store.create("documents", {
      id: documentId,
      createdAt: now.toISOString(),
      documentDate: date,
      documentType: "honorarangebot",
      documentStatus: "draft",
      title,
      clientId: lead.clientId,
      leadId: lead.id,
      templateSource: "manual_upload",
      fileLink,
      version: "registered",
      language,
      amountNetEur: input.amountNetEur,
      amountGrossEur: input.amountGrossEur,
      owner: "Katya"
    });

  if (isHttpError(item)) {
    return item;
  }

  const updatedLead = store.update("leads", String(lead.id), { ...lead, status: "kp_draft_created" });

  if (isHttpError(updatedLead)) {
    return updatedLead;
  }

  return { item, lead: withClientName(store, updatedLead) };
}

function requestLeadMissingInfo(store: CrmStore, lead: CrmRecord, input: CrmRecord, now: Date) {
  const leadWithClient = withClientName(store, lead);
  const clientName = typeof leadWithClient.clientName === "string" ? leadWithClient.clientName : "Unknown client";
  const summary =
    typeof input.summary === "string" && input.summary.trim()
      ? input.summary.trim()
      : lead.missingData ?? "Clarify missing lead intake information.";
  const dueDate = datePlusDays(now, 2);
  const taskId = `TASK-MISSING-INFO-${lead.id}-${dueDate}`;

  const updatedLead = store.update("leads", String(lead.id), {
    ...lead,
    status: "needs_info",
    followupDate: dueDate
  });

  if (isHttpError(updatedLead)) {
    return updatedLead;
  }

  const task =
    store.get("tasks", taskId) ??
    store.create("tasks", {
      id: taskId,
      createdAt: now.toISOString(),
      dueDate,
      owner: "Katya",
      relatedEntityType: "lead",
      relatedEntityId: lead.id,
      clientId: lead.clientId,
      leadId: lead.id,
      taskType: "manual_review",
      priority: lead.urgency ?? "medium",
      title: `Request missing information: ${clientName}`,
      description: summary,
      sourceWorkflow: "L01",
      status: "open"
    });

  if (isHttpError(task)) {
    return task;
  }

  const activity = store.create("activities", {
    id: `ACT-MISSING-INFO-${lead.id}-${now.toISOString().slice(0, 10)}`,
    createdAt: now.toISOString(),
    activityDate: now.toISOString().slice(0, 10),
    relatedEntityType: "lead",
    relatedEntityId: lead.id,
    clientId: lead.clientId,
    leadId: lead.id,
    activityType: "system_note",
    direction: "outbound",
    channel: "system",
    subject: "Missing information requested",
    summary,
    sourceWorkflow: "L01",
    owner: "Katya"
  });

  if (isHttpError(activity)) {
    return activity;
  }

  return { lead: withClientName(store, updatedLead), task, activity };
}

function markLeadKpSent(store: CrmStore, lead: CrmRecord, input: CrmRecord, now: Date) {
  if (lead.status === "kp_sent") {
    const existingDocument = store
      .list("documents")
      .find((document) => document.leadId === lead.id && document.documentStatus === "sent");

    return { lead: withClientName(store, lead), document: existingDocument };
  }

  const channel = typeof input.channel === "string" && input.channel.trim() ? input.channel.trim() : "system";
  const workflowLead = createLeadKpSentWorkflowRecords(store, lead, now, channel);
  const updatedLead = store.update("leads", String(lead.id), { ...workflowLead, status: "kp_sent" });

  if (isHttpError(updatedLead)) {
    return updatedLead;
  }

  const documentId = `DOC-KP-SENT-${lead.id}-${now.toISOString().slice(0, 10)}`;
  const document = store.get("documents", documentId);

  return { lead: withClientName(store, updatedLead), document };
}

function createLeadWonProjectWorkflowRecords(store: CrmStore, lead: CrmRecord): CrmRecord {
  const leadWithClient = withClientName(store, lead);
  const clientName = typeof leadWithClient.clientName === "string" ? leadWithClient.clientName : "Unknown client";
  const existingProject = store.list("projects").find((project) => project.leadId === lead.id);
  const projectId =
    typeof lead.projectId === "string" && lead.projectId ? lead.projectId : existingProject?.id ?? `P-${lead.id}`;
  const now = new Date();
  const projectName = `${clientName} project`;

  if (!existingProject && !store.has("projects", projectId)) {
    store.create("projects", {
      id: projectId,
      clientId: lead.clientId,
      leadId: lead.id,
      projectName,
      projectAddress: lead.projectAddress ?? "-",
      bgfM2: lead.bgfM2 ?? 0,
      wohnflaecheM2: lead.wohnflaecheM2 ?? 0,
      projectType: lead.requestType ?? "other",
      lphScope: "LP1-4",
      hasBauvoranfrage: lead.requestType === "efh_bauvoranfrage",
      hasDenkmalschutz: false,
      hasBefreiung: false,
      totalNetEur: 0,
      totalGrossEur: 0,
      contractDate: now.toISOString().slice(0, 10),
      milestone1Status: "not_due",
      milestone2Status: "not_due",
      milestone3Status: "not_due",
      currentPhase: "negotiation",
      status: "draft"
    });

    store.create("tasks", {
      id: `TASK-PROJECT-SETUP-${projectId}`,
      createdAt: now.toISOString(),
      dueDate: datePlusDays(now, 1),
      owner: "Katya",
      relatedEntityType: "project",
      relatedEntityId: projectId,
      clientId: lead.clientId,
      leadId: lead.id,
      projectId,
      taskType: "create_project_workspace",
      priority: "high",
      title: `Set up project workspace: ${projectName}`,
      description: "Add Drive, Telegram, WhatsApp, Hubstaff, analysis links, and assign project roles.",
      sourceWorkflow: "L03",
      status: "open"
    });
  }

  return {
    ...lead,
    outcome: "contract",
    projectId
  };
}

function convertColdTarget(store: CrmStore, target: CrmRecord) {
  const clientId = `C-${target.id}`;
  const leadId = `L-${target.id}`;
  const today = new Date().toISOString().slice(0, 10);
  const existingClient = store.get("clients", clientId);
  const existingLead = store.get("leads", leadId);
  const client =
    existingClient ??
    store.create("clients", {
      id: clientId,
      createdDate: today,
      name: target.companyName,
      clientType: "bautraeger",
      language: "DE",
      email: target.email,
      phone: target.phone,
      address: target.address,
      source: "cold_outreach",
      notes: target.notesResearch
    });
  const lead =
    existingLead ??
    store.create("leads", {
      id: leadId,
      clientId,
      createdDate: today,
      temperature: "warm",
      requestType: "bautraeger_mfh",
      urgency: target.priority ?? "medium",
      isStandard: false,
      status: "new",
      outcome: "unknown",
      rawInput: `Converted from cold target ${target.id}`,
      missingData: "Scope, exact site, phasing, project complexity"
    });
  const updatedTarget = store.update("cold-targets", target.id, { ...target, outcome: "responded_interested" });
  const created = !existingClient || !existingLead;

  if (created) {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    store.create("activities", {
      id: `ACT-COLD-CONVERT-${target.id}`,
      createdAt: now.toISOString(),
      activityDate: today,
      relatedEntityType: "cold-target",
      relatedEntityId: target.id,
      clientId,
      leadId,
      targetId: target.id,
      activityType: "system_note",
      direction: "system",
      channel: "system",
      subject: "Cold target converted",
      summary: `Converted ${target.companyName} into client ${clientId} and lead ${leadId}.`,
      owner: "Katya"
    });

    store.create("tasks", {
      id: `TASK-QUALIFY-${target.id}`,
      createdAt: now.toISOString(),
      dueDate: datePlusDays(now, 1),
      owner: "Katya",
      relatedEntityType: "lead",
      relatedEntityId: leadId,
      clientId,
      leadId,
      targetId: target.id,
      taskType: "manual_review",
      priority: target.priority ?? "medium",
      title: `Qualify ${target.companyName}`,
      description: "Clarify scope, site, timeline, and whether this should become a manual KP.",
      sourceWorkflow: "L02",
      status: "open"
    });
  }

  return { client, lead, target: updatedTarget, created };
}

function logColdTargetTouch(store: CrmStore, target: CrmRecord, input: CrmRecord, now: Date) {
  const currentTouch = typeof target.currentTouch === "number" && Number.isFinite(target.currentTouch) ? target.currentTouch : 0;
  const nextTouch = currentTouch + 1;
  const nextTouchDate = datePlusDays(now, 7);
  const channel = typeof input.channel === "string" && input.channel.trim() ? input.channel.trim() : "email";
  const summary =
    typeof input.summary === "string" && input.summary.trim()
      ? input.summary.trim()
      : `Logged cold outreach touch ${nextTouch}.`;
  const targetId = String(target.id);
  const companyName = typeof target.companyName === "string" ? target.companyName : "Cold target";
  const updatedTarget = store.update("cold-targets", targetId, {
    ...target,
    currentTouch: nextTouch,
    outcome: target.outcome === "responded_interested" ? target.outcome : "contacted",
    lastTouchDate: now.toISOString().slice(0, 10),
    nextTouchDate
  });

  store.create("activities", {
    id: `ACT-COLD-TOUCH-${targetId}-${nextTouch}`,
    createdAt: now.toISOString(),
    activityDate: now.toISOString().slice(0, 10),
    relatedEntityType: "cold-target",
    relatedEntityId: targetId,
    targetId,
    activityType: channel === "linkedin" ? "linkedin" : channel === "call" ? "call" : "email",
    direction: "outbound",
    channel,
    subject: `Cold outreach touch ${nextTouch}`,
    summary,
    owner: "Katya"
  });

  store.create("tasks", {
    id: `TASK-COLD-NEXT-${targetId}-${nextTouch}`,
    createdAt: now.toISOString(),
    dueDate: nextTouchDate,
    owner: "Katya",
    relatedEntityType: "cold-target",
    relatedEntityId: targetId,
    targetId,
    taskType: "cadence_touch",
    priority: target.priority ?? "medium",
    title: `Next cold touch: ${companyName}`,
    description: `Review response and prepare touch ${nextTouch + 1} for ${companyName}.`,
    sourceWorkflow: "L02",
    status: "open"
  });

  return {
    target: updatedTarget,
    nextTaskId: `TASK-COLD-NEXT-${targetId}-${nextTouch}`
  };
}

function recordColdTargetResponse(store: CrmStore, target: CrmRecord, input: CrmRecord, now: Date) {
  const targetId = String(target.id);
  const outcome = typeof input.outcome === "string" && input.outcome.trim() ? input.outcome.trim() : "responded_later";
  const summary = typeof input.summary === "string" && input.summary.trim() ? input.summary.trim() : `Recorded cold response: ${outcome}.`;
  const nextTouchDate = outcome === "responded_later" ? datePlusDays(now, 90) : target.nextTouchDate;
  const updatedTarget = store.update("cold-targets", targetId, {
    ...target,
    outcome,
    lastResponseDate: now.toISOString().slice(0, 10),
    nextTouchDate
  });

  if (isHttpError(updatedTarget)) {
    return updatedTarget;
  }

  const activity = store.create("activities", {
    id: `ACT-COLD-RESPONSE-${targetId}-${now.toISOString().slice(0, 10)}`,
    createdAt: now.toISOString(),
    activityDate: now.toISOString().slice(0, 10),
    relatedEntityType: "cold-target",
    relatedEntityId: targetId,
    targetId,
    activityType: "system_note",
    direction: "inbound",
    channel: "system",
    subject: "Cold outreach response",
    summary,
    sourceWorkflow: "L02",
    owner: "Katya"
  });

  if (isHttpError(activity)) {
    return activity;
  }

  if (outcome === "not_fit" || outcome === "not_interested") {
    store
      .list("tasks")
      .filter((task) => task.targetId === targetId && task.taskType === "cadence_touch" && task.status === "open")
      .forEach((task) => {
        store.update("tasks", String(task.id), {
          ...task,
          status: "cancelled",
          completedAt: now.toISOString(),
          completionSummary: summary
        });
      });
  }

  let task: CrmRecord | undefined;

  if (outcome === "responded_interested") {
    const taskId = `TASK-COLD-CONVERT-${targetId}`;
    const existingTask = store.get("tasks", taskId);
    if (existingTask) {
      task = existingTask;
    } else {
      const createdTask = store.create("tasks", {
        id: taskId,
        createdAt: now.toISOString(),
        dueDate: datePlusDays(now, 1),
        owner: "Katya",
        relatedEntityType: "cold-target",
        relatedEntityId: targetId,
        targetId,
        taskType: "manual_review",
        priority: "high",
        title: `Review interested cold response: ${String(target.companyName ?? target.name ?? targetId)}`,
        description: summary,
        sourceWorkflow: "L02",
        status: "open"
      });

      if (isHttpError(createdTask)) {
        return createdTask;
      }

      task = createdTask;
    }
  }

  return { target: updatedTarget, activity, task };
}

function publishContentCase(store: CrmStore, contentCase: CrmRecord, input: CrmRecord, now: Date) {
  const channel = typeof input.channel === "string" && input.channel.trim() ? input.channel.trim() : contentCase.recommendedChannels ?? "manual";
  const publishedAt = now.toISOString();
  const item = store.update("content", String(contentCase.id), {
    ...contentCase,
    status: "published",
    publishedAt,
    publishedChannel: channel
  });

  if (isHttpError(item)) {
    return item;
  }

  const activity = store.create("activities", {
    id: `ACT-CONTENT-PUBLISH-${contentCase.id}`,
    createdAt: publishedAt,
    activityDate: publishedAt.slice(0, 10),
    relatedEntityType: "content",
    relatedEntityId: contentCase.id,
    clientId: contentCase.clientId,
    leadId: contentCase.leadId,
    projectId: contentCase.projectId,
    caseId: contentCase.id,
    activityType: "publication",
    direction: "outbound",
    channel,
    subject: "Content published",
    summary: `Published ${contentCase.id} to ${channel}.`,
    owner: contentCase.owner ?? "Katya"
  });

  if (isHttpError(activity)) {
    return activity;
  }

  const publishTask = store.get("tasks", `TASK-CONTENT-PUBLISH-${contentCase.id}`);
  const task =
    publishTask && publishTask.status !== "done"
      ? store.update("tasks", String(publishTask.id), {
          ...publishTask,
          status: "done",
          completedAt: publishedAt,
          completionSummary: `Published to ${channel}.`
        })
      : publishTask;

  if (isHttpError(task)) {
    return task;
  }

  return { item, activity, task };
}

function createProjectWorkspaceReadiness(store: CrmStore, project: CrmRecord) {
  const linkFields = ["driveLink", "telegramLink", "whatsappLink", "hubstaffLink", "analysisLink"];
  const requiredLinks = linkFields.map((field) => ({
    field,
    complete: typeof project[field] === "string" && String(project[field]).trim().length > 0
  }));
  const projectTeam = store.list("project-team-members").filter((member) => member.projectId === project.id);
  const teamRoles = [
    {
      role: "main_architect",
      assigned: projectTeam.some((member) => member.role === "main_architect")
    }
  ];
  const openSetupTasks = store
    .list("tasks")
    .filter((task) => task.projectId === project.id && task.taskType === "create_project_workspace" && task.status !== "done" && task.status !== "cancelled").length;
  const completeLinks = requiredLinks.filter((link) => link.complete).length;
  const assignedRoles = teamRoles.filter((role) => role.assigned).length;

  return {
    projectId: project.id,
    ready: completeLinks === requiredLinks.length && assignedRoles === teamRoles.length && openSetupTasks === 0,
    requiredLinks,
    teamRoles,
    openSetupTasks,
    checklist: `${completeLinks} of ${requiredLinks.length} links, ${assignedRoles} roles, ${openSetupTasks} open setup tasks`
  };
}

function saveProjectWorkspaceLinks(store: CrmStore, project: CrmRecord, input: CrmRecord, now: Date) {
  const item = store.update("projects", String(project.id), {
    ...project,
    driveLink: typeof input.driveLink === "string" ? input.driveLink : project.driveLink,
    telegramLink: typeof input.telegramLink === "string" ? input.telegramLink : project.telegramLink,
    whatsappLink: typeof input.whatsappLink === "string" ? input.whatsappLink : project.whatsappLink,
    hubstaffLink: typeof input.hubstaffLink === "string" ? input.hubstaffLink : project.hubstaffLink,
    analysisLink: typeof input.analysisLink === "string" ? input.analysisLink : project.analysisLink,
    workspaceLinksUpdatedAt: now.toISOString(),
    currentPhase: "workspace_setup"
  });

  if (isHttpError(item)) {
    return item;
  }

  const setupTask = store.get("tasks", `TASK-PROJECT-SETUP-${project.id}`);

  if (setupTask) {
    store.update("tasks", String(setupTask.id), {
      ...setupTask,
      status: "done",
      completedAt: now.toISOString(),
      completionSummary: "Workspace links saved."
    });
  }

  return { item: { ...item, openWorkspaceTasks: 0, workspaceChecklist: "0 open setup tasks" } };
}

function assignProjectTeamMember(store: CrmStore, project: CrmRecord, input: CrmRecord, now: Date) {
  const personName = typeof input.personName === "string" && input.personName.trim() ? input.personName.trim() : "";
  const role = typeof input.role === "string" && input.role.trim() ? input.role.trim() : "";

  if (!personName || !role) {
    return createHttpError(400, "invalid_body", "personName and role are required");
  }

  const memberId = `PT-${project.id}-${role}`;
  const existingMember = store.get("project-team-members", memberId);
  const item =
    existingMember ??
    store.create("project-team-members", {
      id: memberId,
      createdAt: now.toISOString(),
      projectId: project.id,
      clientId: project.clientId,
      personName,
      role,
      email: typeof input.email === "string" ? input.email : undefined,
      activeFrom: now.toISOString().slice(0, 10)
    });

  if (isHttpError(item)) {
    return item;
  }

  const projectUpdate = store.update("projects", String(project.id), {
    ...project,
    currentPhase: "client_onboarding"
  });

  if (isHttpError(projectUpdate)) {
    return projectUpdate;
  }

  const activityId = `ACT-PROJECT-TEAM-${project.id}-${role}`;
  const existingActivity = store.get("activities", activityId);
  const activity =
    existingActivity ??
    store.create("activities", {
      id: activityId,
      createdAt: now.toISOString(),
      activityDate: now.toISOString().slice(0, 10),
      relatedEntityType: "project",
      relatedEntityId: project.id,
      clientId: project.clientId,
      leadId: project.leadId,
      projectId: project.id,
      activityType: "system_note",
      direction: "system",
      channel: "system",
      subject: "Project role assigned",
      summary: `${personName} assigned as ${role}.`,
      sourceWorkflow: "L03",
      owner: "Katya"
    });

  if (isHttpError(activity)) {
    return activity;
  }

  return { item, project: projectUpdate, activity };
}

function submitContentCaseForReview(store: CrmStore, contentCase: CrmRecord, now: Date) {
  const item = store.update("content", String(contentCase.id), {
    ...contentCase,
    status: "review",
    submittedForReviewAt: now.toISOString()
  });

  if (isHttpError(item)) {
    return item;
  }

  const taskId = `TASK-CONTENT-REVIEW-${contentCase.id}`;
  const existingTask = store.get("tasks", taskId);
  const task =
    existingTask ??
    store.create("tasks", {
      id: taskId,
      createdAt: now.toISOString(),
      dueDate: datePlusDays(now, 1),
      owner: contentCase.owner ?? "Katya",
      relatedEntityType: "content",
      relatedEntityId: contentCase.id,
      clientId: contentCase.clientId,
      leadId: contentCase.leadId,
      projectId: contentCase.projectId,
      caseId: contentCase.id,
      taskType: "content_review",
      priority: "medium",
      title: `Review content case: ${contentCase.id}`,
      description: `Review content idea before scheduling publication: ${contentCase.coreIdea ?? ""}`,
      sourceWorkflow: "L04",
      status: "open"
    });

  if (isHttpError(task)) {
    return task;
  }

  return { item, task };
}

function draftContentCase(store: CrmStore, contentCase: CrmRecord, input: CrmRecord, now: Date) {
  const missingMaterials = typeof input.missingMaterials === "string" ? input.missingMaterials : contentCase.missingMaterials;
  const hasMissingMaterials = typeof missingMaterials === "string" && missingMaterials.trim().length > 0;
  const item = store.update("content", String(contentCase.id), {
    ...contentCase,
    status: hasMissingMaterials ? "needs_visuals" : "drafted",
    transcript: typeof input.transcript === "string" ? input.transcript : contentCase.transcript,
    missingMaterials,
    draftedAt: now.toISOString()
  });

  if (isHttpError(item)) {
    return item;
  }

  const activity = store.create("activities", {
    id: `ACT-CONTENT-DRAFT-${contentCase.id}-${now.toISOString().slice(0, 10)}`,
    createdAt: now.toISOString(),
    activityDate: now.toISOString().slice(0, 10),
    relatedEntityType: "content",
    relatedEntityId: contentCase.id,
    clientId: contentCase.clientId,
    leadId: contentCase.leadId,
    projectId: contentCase.projectId,
    caseId: contentCase.id,
    activityType: "system_note",
    direction: "internal",
    channel: "system",
    subject: "Content drafted",
    summary: `Drafted content case ${contentCase.id}.`,
    sourceWorkflow: "L04",
    owner: contentCase.owner ?? "Katya"
  });

  if (isHttpError(activity)) {
    return activity;
  }

  const taskId = `TASK-CONTENT-MATERIALS-${contentCase.id}`;
  const task = hasMissingMaterials
    ? store.get("tasks", taskId) ??
      store.create("tasks", {
        id: taskId,
        createdAt: now.toISOString(),
        dueDate: datePlusDays(now, 1),
        owner: contentCase.owner ?? "Katya",
        relatedEntityType: "content",
        relatedEntityId: contentCase.id,
        clientId: contentCase.clientId,
        leadId: contentCase.leadId,
        projectId: contentCase.projectId,
        caseId: contentCase.id,
        taskType: "manual_review",
        priority: "medium",
        title: `Collect content materials: ${contentCase.id}`,
        description: missingMaterials,
        sourceWorkflow: "L04",
        status: "open"
      })
    : undefined;

  if (isHttpError(task)) {
    return task;
  }

  return { item, activity, task };
}

function scheduleContentCase(store: CrmStore, contentCase: CrmRecord, input: CrmRecord, now: Date) {
  const scheduledFor = typeof input.scheduledFor === "string" && input.scheduledFor.trim() ? input.scheduledFor.trim() : datePlusDays(now, 2);
  const channel = typeof input.channel === "string" && input.channel.trim() ? input.channel.trim() : contentCase.recommendedChannels ?? "manual";
  const item = store.update("content", String(contentCase.id), {
    ...contentCase,
    status: "scheduled",
    scheduledFor,
    scheduledChannel: channel,
    scheduledAt: now.toISOString()
  });

  if (isHttpError(item)) {
    return item;
  }

  const taskId = `TASK-CONTENT-PUBLISH-${contentCase.id}`;
  const existingTask = store.get("tasks", taskId);
  const task =
    existingTask ??
    store.create("tasks", {
      id: taskId,
      createdAt: now.toISOString(),
      dueDate: scheduledFor.slice(0, 10),
      owner: contentCase.owner ?? "Katya",
      relatedEntityType: "content",
      relatedEntityId: contentCase.id,
      clientId: contentCase.clientId,
      leadId: contentCase.leadId,
      projectId: contentCase.projectId,
      caseId: contentCase.id,
      taskType: "publish",
      priority: "medium",
      title: `Publish content case: ${contentCase.id}`,
      description: `Publish ${contentCase.id} to ${channel}.`,
      sourceWorkflow: "L04",
      status: "open"
    });

  if (isHttpError(task)) {
    return task;
  }

  return { item, task };
}

function completeTask(store: CrmStore, task: CrmRecord, input: CrmRecord) {
  const now = new Date();
  const completedAt = now.toISOString();
  const summary = typeof input.summary === "string" && input.summary.trim() ? input.summary.trim() : `Completed task ${task.id}.`;
  const outcome = typeof input.outcome === "string" && input.outcome.trim() ? input.outcome.trim() : undefined;
  const completedTask = store.update("tasks", task.id, {
    ...task,
    status: "done",
    completedAt,
    outcome,
    completionSummary: summary
  });
  const lead =
    typeof task.leadId === "string" && outcome
      ? store.update("leads", task.leadId, {
          id: task.leadId,
          outcome,
          status: outcome === "contract" ? "won" : outcome === "declined" || outcome === "not_fit" ? "lost" : outcome
        })
      : undefined;

  if (typeof task.leadId === "string") {
    store.create("activities", {
      id: `ACT-TASK-COMPLETE-${task.id}`,
      createdAt: completedAt,
      activityDate: completedAt.slice(0, 10),
      relatedEntityType: "task",
      relatedEntityId: task.id,
      clientId: task.clientId,
      leadId: task.leadId,
      projectId: task.projectId,
      targetId: task.targetId,
      activityType: task.taskType === "follow_up" ? "followup" : "system_note",
      direction: "system",
      channel: "system",
      subject: task.taskType === "follow_up" ? "Follow-up completed" : "Task completed",
      summary,
      owner: task.owner ?? "Katya"
    });
  }

  return { task: completedTask, lead };
}

function approveActionPlan(store: CrmStore, plan: CrmRecord, input: CrmRecord, now: Date) {
  const createdAt = now.toISOString();
  const today = createdAt.slice(0, 10);
  const dueDate = typeof input.dueDate === "string" && input.dueDate.trim() ? input.dueDate.trim() : today;
  const approvedPlan = store.update("action-plans", String(plan.id), {
    ...plan,
    status: "approved",
    approvedAt: createdAt
  });

  if (isHttpError(approvedPlan)) {
    return approvedPlan;
  }

  const task = store.create("tasks", {
    id: `TASK-ACTION-PLAN-${plan.id}`,
    createdAt,
    dueDate,
    owner: "Katya",
    relatedEntityType: "action-plan",
    relatedEntityId: plan.id,
    clientId: plan.clientId,
    leadId: plan.leadId,
    taskType: "manual_review",
    priority: "high",
    title: "Review approved action plan",
    description: `${plan.objective ?? "Approved action plan"}: ${plan.draftMessage ?? ""}`,
    sourceWorkflow: "AI_ACTION_PLAN",
    status: "open"
  });

  if (isHttpError(task)) {
    return task;
  }

  const activity = store.create("activities", {
    id: `ACT-ACTION-PLAN-${plan.id}`,
    createdAt,
    activityDate: today,
    relatedEntityType: "action-plan",
    relatedEntityId: plan.id,
    clientId: plan.clientId,
    leadId: plan.leadId,
    activityType: "system_note",
    direction: "system",
    channel: "system",
    subject: "Action plan approved",
    summary: `Approved ${plan.id}; review task ${task.id} created before any client communication.`,
    owner: "Katya"
  });

  if (isHttpError(activity)) {
    return activity;
  }

  return { item: approvedPlan, task, activity };
}

function registerResourceRoutes(app: express.Express, store: CrmStore, definition: CrmResourceDefinition, options: Required<AppOptions>) {
  app.get(`/api/${definition.path}`, (request, response) => {
    const items = listResourceItems(store, definition, request.query);
    response.json(paginateList(items, request.query));
  });

  if (definition.name === "leads") {
    app.get(`/api/${definition.path}/export.csv`, (request, response) => {
      const items = applyLeadListQuery(withClientNames(store), request.query);
      response
        .type("text/csv")
        .setHeader("Content-Disposition", 'attachment; filename="reyzbikh-leads.csv"')
        .send(createLeadCsv(items));
    });

    app.get(`/api/${definition.path}/:id/related`, (request, response) => {
      if (!store.has("leads", request.params.id)) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      return response.json({
        activities: recordsByLeadId(store, "activities", request.params.id),
        tasks: recordsByLeadId(store, "tasks", request.params.id),
        documents: recordsByLeadId(store, "documents", request.params.id),
        projects: recordsByLeadId(store, "projects", request.params.id),
        researchNotes: recordsByLeadId(store, "research-notes", request.params.id),
        actionPlans: recordsByLeadId(store, "action-plans", request.params.id),
        scheduledActions: recordsByLeadId(store, "scheduled-actions", request.params.id)
      });
    });

    app.get(`/api/${definition.path}/:id/price-preview`, (request, response) => {
      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      return response.json(createLeadPricePreview(store, lead));
    });

    app.post(`/api/${definition.path}/:id/generate-kp`, (request, response) => {
      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const result = generateLeadKpDraft(store, lead, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.status(201).json(result);
    });

    app.post(`/api/${definition.path}/:id/register-kp`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const result = registerLeadKpDocument(store, lead, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.status(201).json(result);
    });

    app.post(`/api/${definition.path}/:id/request-info`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const result = requestLeadMissingInfo(store, lead, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.status(201).json(result);
    });

    app.post(`/api/${definition.path}/:id/send-kp`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const result = markLeadKpSent(store, lead, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/action-plans/from-prompt`, async (request, response) => {
      const input = requestBodyToObject(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";

      if (!prompt) {
        return sendHttpError(response, createHttpError(400, "invalid_body", "prompt must be a non-empty string"));
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      if (typeof lead.clientId !== "string") {
        return sendHttpError(response, createHttpError(422, "missing_relationship", `lead ${lead.id} does not have a clientId`));
      }

      const createdAt = options.now().toISOString();

      try {
        const draft = await createActionPlanDraftFromPrompt(
          {
            id: createActionPlanId(String(lead.id), new Date(createdAt)),
            createdAt,
            leadId: String(lead.id),
            clientId: lead.clientId,
            prompt
          },
          options.actionPlanParserClient
        );
        const actionPlanDefinition = crmResources.find((resource) => resource.name === "action-plans");
        const validationError = actionPlanDefinition ? validateResourceInput(actionPlanDefinition, store, draft) : undefined;

        if (validationError) {
          return sendHttpError(response, validationError);
        }

        const item = store.create("action-plans", draft);

        if (isHttpError(item)) {
          return sendHttpError(response, item);
        }

        return response.status(201).json({ item });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Action plan generation failed";
        return sendHttpError(response, createHttpError(502, "action_plan_generation_failed", message));
      }
    });

    app.post(`/api/${definition.path}/:id/research-notes/from-brief`, (request, response) => {
      const input = requestBodyToObject(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const note = createAssistedResearchNote(lead, input, options.now());

      if (isHttpError(note)) {
        return sendHttpError(response, note);
      }

      const researchDefinition = crmResources.find((resource) => resource.name === "research-notes");
      const validationError = researchDefinition ? validateResourceInput(researchDefinition, store, note) : undefined;

      if (validationError) {
        return sendHttpError(response, validationError);
      }

      const item = store.create("research-notes", note);

      if (isHttpError(item)) {
        return sendHttpError(response, item);
      }

      return response.status(201).json({ item });
    });

    app.post(`/api/${definition.path}/:id/tasks/from-prompt`, (request, response) => {
      const input = requestBodyToObject(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const lead = store.get("leads", request.params.id);

      if (!lead) {
        return sendHttpError(response, createHttpError(404, "not_found", `leads record ${request.params.id} was not found`));
      }

      const result = createTaskPlanFromPrompt(lead, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      const taskDefinition = crmResources.find((resource) => resource.name === "tasks");
      const activityDefinition = crmResources.find((resource) => resource.name === "activities");
      const taskValidationError = taskDefinition ? validateResourceInput(taskDefinition, store, result.task) : undefined;
      const activityValidationError = activityDefinition ? validateResourceInput(activityDefinition, store, result.activity) : undefined;

      if (taskValidationError) {
        return sendHttpError(response, taskValidationError);
      }

      if (activityValidationError) {
        return sendHttpError(response, activityValidationError);
      }

      const task = store.create("tasks", result.task);

      if (isHttpError(task)) {
        return sendHttpError(response, task);
      }

      const activity = store.create("activities", result.activity);

      if (isHttpError(activity)) {
        return sendHttpError(response, activity);
      }

      return response.status(201).json({ task, activity });
    });
  }

  if (definition.name === "cold-targets") {
    app.post(`/api/${definition.path}/:id/touch`, (request, response) => {
      const target = store.get("cold-targets", request.params.id);

      if (!target) {
        return sendHttpError(response, createHttpError(404, "not_found", `cold-targets record ${request.params.id} was not found`));
      }

      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      return response.json(logColdTargetTouch(store, target, input, options.now()));
    });

    app.post(`/api/${definition.path}/:id/response`, (request, response) => {
      const target = store.get("cold-targets", request.params.id);

      if (!target) {
        return sendHttpError(response, createHttpError(404, "not_found", `cold-targets record ${request.params.id} was not found`));
      }

      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const result = recordColdTargetResponse(store, target, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/convert`, (request, response) => {
      const target = store.get("cold-targets", request.params.id);

      if (!target) {
        return sendHttpError(response, createHttpError(404, "not_found", `cold-targets record ${request.params.id} was not found`));
      }

      const converted = convertColdTarget(store, target);
      return response.status(converted.created ? 201 : 200).json(converted);
    });
  }

  if (definition.name === "tasks") {
    app.get(`/api/${definition.path}/export.csv`, (request, response) => {
      const items = applyTaskListQuery(store.list("tasks"), request.query);
      response
        .type("text/csv")
        .setHeader("Content-Disposition", 'attachment; filename="reyzbikh-tasks.csv"')
        .send(createTaskCsv(items));
    });

    app.post(`/api/${definition.path}/:id/complete`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const task = store.get("tasks", request.params.id);

      if (!task) {
        return sendHttpError(response, createHttpError(404, "not_found", `tasks record ${request.params.id} was not found`));
      }

      const result = completeTask(store, task, input);
      return response.json(result);
    });
  }

  if (definition.name === "documents") {
    app.get(`/api/${definition.path}/export.csv`, (request, response) => {
      const items = applyDocumentListQuery(store.list("documents"), request.query);
      response
        .type("text/csv")
        .setHeader("Content-Disposition", 'attachment; filename="reyzbikh-documents.csv"')
        .send(createDocumentCsv(items));
    });
  }

  if (definition.name === "projects") {
    app.get(`/api/${definition.path}/:id/workspace-readiness`, (request, response) => {
      const project = store.get("projects", request.params.id);

      if (!project) {
        return sendHttpError(response, createHttpError(404, "not_found", `projects record ${request.params.id} was not found`));
      }

      return response.json(createProjectWorkspaceReadiness(store, project));
    });

    app.post(`/api/${definition.path}/:id/workspace-links`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const project = store.get("projects", request.params.id);

      if (!project) {
        return sendHttpError(response, createHttpError(404, "not_found", `projects record ${request.params.id} was not found`));
      }

      const result = saveProjectWorkspaceLinks(store, project, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/team-members`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const project = store.get("projects", request.params.id);

      if (!project) {
        return sendHttpError(response, createHttpError(404, "not_found", `projects record ${request.params.id} was not found`));
      }

      const result = assignProjectTeamMember(store, project, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.status(201).json(result);
    });
  }

  if (definition.name === "action-plans") {
    app.post(`/api/${definition.path}/:id/approve`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const plan = store.get("action-plans", request.params.id);

      if (!plan) {
        return sendHttpError(response, createHttpError(404, "not_found", `action-plans record ${request.params.id} was not found`));
      }

      const result = approveActionPlan(store, plan, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });
  }

  if (definition.name === "playbooks") {
    app.post(`/api/${definition.path}/from-prompt`, (request, response) => {
      const input = requestBodyToObject(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const draft = createPlaybookDraftFromPrompt(input, options.now());

      if (isHttpError(draft)) {
        return sendHttpError(response, draft);
      }

      const validationError = validateResourceInput(definition, store, draft);

      if (validationError) {
        return sendHttpError(response, validationError);
      }

      const item = store.create("playbooks", draft);

      if (isHttpError(item)) {
        return sendHttpError(response, item);
      }

      return response.status(201).json({ item });
    });
  }

  if (definition.name === "content") {
    app.get(`/api/${definition.path}/export.csv`, (request, response) => {
      const items = applyContentListQuery(store.list("content"), request.query);
      response
        .type("text/csv")
        .setHeader("Content-Disposition", 'attachment; filename="reyzbikh-content.csv"')
        .send(createContentCsv(items));
    });

    app.post(`/api/${definition.path}/:id/publish`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const contentCase = store.get("content", request.params.id);

      if (!contentCase) {
        return sendHttpError(response, createHttpError(404, "not_found", `content record ${request.params.id} was not found`));
      }

      const result = publishContentCase(store, contentCase, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/draft`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const contentCase = store.get("content", request.params.id);

      if (!contentCase) {
        return sendHttpError(response, createHttpError(404, "not_found", `content record ${request.params.id} was not found`));
      }

      const result = draftContentCase(store, contentCase, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/submit-review`, (request, response) => {
      const contentCase = store.get("content", request.params.id);

      if (!contentCase) {
        return sendHttpError(response, createHttpError(404, "not_found", `content record ${request.params.id} was not found`));
      }

      const result = submitContentCaseForReview(store, contentCase, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });

    app.post(`/api/${definition.path}/:id/schedule`, (request, response) => {
      const input = requestBodyToRecord(request.body);

      if (isHttpError(input)) {
        return sendHttpError(response, input);
      }

      const contentCase = store.get("content", request.params.id);

      if (!contentCase) {
        return sendHttpError(response, createHttpError(404, "not_found", `content record ${request.params.id} was not found`));
      }

      const result = scheduleContentCase(store, contentCase, input, options.now());

      if (isHttpError(result)) {
        return sendHttpError(response, result);
      }

      return response.json(result);
    });
  }

  app.get(`/api/${definition.path}/:id`, (request, response) => {
    const item = store.get(definition.name, request.params.id);

    if (!item) {
      return sendHttpError(response, createHttpError(404, "not_found", `${definition.name} record ${request.params.id} was not found`));
    }

    const responseItem =
      definition.name === "leads"
        ? withClientName(store, item)
        : definition.name === "projects"
          ? withProjectWorkspaceProgress(store).find((project) => project.id === item.id) ?? item
          : item;

    return response.json({ item: responseItem });
  });

  app.post(`/api/${definition.path}`, (request, response) => {
    const input = requestBodyToRecord(request.body);

    if (isHttpError(input)) {
      return sendHttpError(response, input);
    }

    const validationError = validateResourceInput(definition, store, input);

    if (validationError) {
      return sendHttpError(response, validationError);
    }

    const item = store.create(definition.name, input);

    if (isHttpError(item)) {
      return sendHttpError(response, item);
    }

    return response.status(201).json({ item });
  });

  app.patch(`/api/${definition.path}/:id`, (request, response) => {
    const input = requestBodyToRecord(request.body);

    if (isHttpError(input)) {
      return sendHttpError(response, input);
    }

    const validationError = validateResourceInput(definition, store, input);

    if (validationError) {
      return sendHttpError(response, validationError);
    }

    const currentLead = definition.name === "leads" ? store.get("leads", request.params.id) : undefined;
    const patch =
      currentLead && currentLead.status !== "kp_sent" && input.status === "kp_sent"
        ? createLeadKpSentWorkflowRecords(store, { ...currentLead, ...input, id: request.params.id }, options.now())
        : currentLead && currentLead.status !== "won" && input.status === "won"
          ? createLeadWonProjectWorkflowRecords(store, { ...currentLead, ...input, id: request.params.id })
        : input;
    const item = store.update(definition.name, request.params.id, patch);

    if (isHttpError(item)) {
      return sendHttpError(response, item);
    }

    return response.json({ item: definition.name === "leads" ? withClientName(store, item) : item });
  });

  app.delete(`/api/${definition.path}/:id`, (request, response) => {
    const error = store.delete(definition.name, request.params.id);

    if (error) {
      return sendHttpError(response, error);
    }

    return response.status(204).send();
  });
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const store = createCrmStore();
  const resolvedOptions: Required<AppOptions> = {
    actionPlanParserClient: options.actionPlanParserClient ?? createDefaultActionPlanParserClient(),
    now: options.now ?? (() => new Date())
  };

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ status: "ok", service: "reyzbikh-crm-api" });
  });

  app.get("/api/dashboard", (_request, response) => {
    const leads = store.list("leads");
    const tasks = store.list("tasks");
    const projects = store.list("projects");
    const coldTargets = store.list("cold-targets");

    response.json({
      metrics: [
        { label: "Hot leads", value: leads.filter((lead) => lead.temperature === "hot").length, hint: "Need attention" },
        { label: "Follow-up today", value: tasks.filter((task) => task.taskType === "follow_up").length, hint: "Open reminders" },
        { label: "Projects active", value: projects.filter((project) => project.status === "active").length, hint: "Operational projects" },
        { label: "Cold cadence", value: coldTargets.length, hint: "Bautraeger targets" },
        { label: "Open tasks", value: tasks.filter((task) => task.status !== "done").length, hint: "Across workflows" }
      ]
    });
  });

  app.post("/api/import", (request, response) => {
    const result = runImport(store, request.body);

    if (isHttpError(result)) {
      return sendHttpError(response, result);
    }

    return response.status(!result.dryRun && result.errors.length > 0 ? 422 : 200).json(result);
  });

  for (const resource of crmResources) {
    registerResourceRoutes(app, store, resource, resolvedOptions);
  }

  return app;
}
