import {
  sampleActionPlans,
  sampleClients,
  sampleColdTargets,
  sampleActivities,
  sampleContentCases,
  sampleDocuments,
  sampleFeedbackItems,
  sampleLeads,
  sampleMessageTemplates,
  samplePlaybooks,
  samplePriceRows,
  sampleProjects,
  sampleProjectTeamMembers,
  sampleResearchNotes,
  sampleScheduledActions,
  sampleTasks
} from "@reyzbikh/database";
import { createHttpError, type HttpError } from "./http-errors";

export type CrmRecord = {
  id: string;
  [key: string]: unknown;
};

export type ResourceName =
  | "clients"
  | "leads"
  | "projects"
  | "project-team-members"
  | "price-table"
  | "cold-targets"
  | "activities"
  | "tasks"
  | "documents"
  | "content"
  | "feedback-items"
  | "playbooks"
  | "message-templates"
  | "research-notes"
  | "action-plans"
  | "scheduled-actions";

type ResourceMap = Map<string, CrmRecord>;

const seedData: Record<ResourceName, CrmRecord[]> = {
  clients: sampleClients as CrmRecord[],
  leads: sampleLeads as CrmRecord[],
  projects: sampleProjects as CrmRecord[],
  "project-team-members": sampleProjectTeamMembers as CrmRecord[],
  "price-table": samplePriceRows as CrmRecord[],
  "cold-targets": sampleColdTargets as CrmRecord[],
  activities: sampleActivities as CrmRecord[],
  tasks: sampleTasks as CrmRecord[],
  documents: sampleDocuments as CrmRecord[],
  content: sampleContentCases as CrmRecord[],
  "feedback-items": sampleFeedbackItems as CrmRecord[],
  playbooks: samplePlaybooks as CrmRecord[],
  "message-templates": sampleMessageTemplates as CrmRecord[],
  "research-notes": sampleResearchNotes as CrmRecord[],
  "action-plans": sampleActionPlans as CrmRecord[],
  "scheduled-actions": sampleScheduledActions as CrmRecord[]
};

function cloneRecord(record: CrmRecord): CrmRecord {
  return { ...record };
}

function createResourceMap(records: CrmRecord[]): ResourceMap {
  return new Map(records.map((record) => [record.id, cloneRecord(record)]));
}

function isHttpError(result: CrmRecord | HttpError): result is HttpError {
  return typeof result.status === "number" && "code" in result && "message" in result;
}

export type CrmStore = ReturnType<typeof createCrmStore>;

export function createCrmStore() {
  const resources = new Map<ResourceName, ResourceMap>(
    Object.entries(seedData).map(([name, records]) => [name as ResourceName, createResourceMap(records)])
  );

  function getResource(name: ResourceName): ResourceMap {
    const resource = resources.get(name);

    if (!resource) {
      throw new Error(`Unknown CRM resource: ${name}`);
    }

    return resource;
  }

  function get(name: ResourceName, id: string): CrmRecord | undefined {
    const record = getResource(name).get(id);
    return record ? cloneRecord(record) : undefined;
  }

  function requireRecord(name: ResourceName, id: string): CrmRecord | HttpError {
    const record = get(name, id);

    if (!record) {
      return createHttpError(404, "not_found", `${name} record ${id} was not found`);
    }

    return record;
  }

  return {
    list(name: ResourceName): CrmRecord[] {
      return [...getResource(name).values()].map(cloneRecord);
    },

    get,

    has(name: ResourceName, id: string): boolean {
      return getResource(name).has(id);
    },

    create(name: ResourceName, input: CrmRecord): CrmRecord | HttpError {
      if (!input.id) {
        return createHttpError(400, "missing_id", "id is required");
      }

      const resource = getResource(name);

      if (resource.has(input.id)) {
        return createHttpError(409, "duplicate_id", `${name} record ${input.id} already exists`);
      }

      const record = cloneRecord(input);
      resource.set(record.id, record);
      return cloneRecord(record);
    },

    update(name: ResourceName, id: string, patch: CrmRecord): CrmRecord | HttpError {
      const current = requireRecord(name, id);

      if (isHttpError(current)) {
        return current;
      }

      const next = { ...current, ...patch, id };
      getResource(name).set(id, next);
      return cloneRecord(next);
    },

    delete(name: ResourceName, id: string): HttpError | undefined {
      if (!getResource(name).delete(id)) {
        return createHttpError(404, "not_found", `${name} record ${id} was not found`);
      }

      return undefined;
    }
  };
}
