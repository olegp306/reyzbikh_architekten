import {
  actionPlanStatuses,
  clientTypes,
  coldOutcomes,
  activityDirections,
  activityTypes,
  contentStatuses,
  documentStatuses,
  feedbackPriorities,
  feedbackRequestTypes,
  feedbackSources,
  feedbackStatuses,
  languages,
  leadOutcomes,
  leadStatuses,
  leadTemperatures,
  messageTemplateStatuses,
  playbookSafetyModes,
  playbookStatuses,
  priorities,
  projectPhases,
  projectRoles,
  projectStatuses,
  researchStatuses,
  requestTypes,
  scheduledActionStatuses,
  scheduledActionTypes,
  taskStatuses,
  taskTypes
} from "@reyzbikh/database";
import { createHttpError, type HttpError } from "./http-errors";
import type { CrmRecord, CrmStore, ResourceName } from "./crm-store";

type EnumRule = {
  field: string;
  values: readonly string[];
};

type RelationshipRule = {
  field: string;
  resource: ResourceName;
};

export type CrmResourceDefinition = {
  name: ResourceName;
  path: string;
  enumRules: EnumRule[];
  relationshipRules: RelationshipRule[];
};

export const crmResources: CrmResourceDefinition[] = [
  {
    name: "clients",
    path: "clients",
    enumRules: [
      { field: "clientType", values: clientTypes },
      { field: "language", values: languages }
    ],
    relationshipRules: []
  },
  {
    name: "leads",
    path: "leads",
    enumRules: [
      { field: "temperature", values: leadTemperatures },
      { field: "requestType", values: requestTypes },
      { field: "urgency", values: priorities },
      { field: "status", values: leadStatuses },
      { field: "outcome", values: leadOutcomes },
      { field: "preferredLanguage", values: languages },
      { field: "detectedLanguage", values: languages },
      { field: "replyLanguage", values: languages }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "projectId", resource: "projects" }
    ]
  },
  {
    name: "projects",
    path: "projects",
    enumRules: [
      { field: "projectType", values: requestTypes },
      { field: "currentPhase", values: projectPhases },
      { field: "status", values: projectStatuses }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" }
    ]
  },
  {
    name: "project-team-members",
    path: "project-team-members",
    enumRules: [{ field: "role", values: projectRoles }],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "projectId", resource: "projects" }
    ]
  },
  {
    name: "price-table",
    path: "price-table",
    enumRules: [],
    relationshipRules: []
  },
  {
    name: "cold-targets",
    path: "cold-targets",
    enumRules: [
      { field: "priority", values: priorities },
      { field: "outcome", values: coldOutcomes }
    ],
    relationshipRules: []
  },
  {
    name: "activities",
    path: "activities",
    enumRules: [
      { field: "activityType", values: activityTypes },
      { field: "direction", values: activityDirections }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" },
      { field: "projectId", resource: "projects" },
      { field: "targetId", resource: "cold-targets" },
      { field: "caseId", resource: "content" }
    ]
  },
  {
    name: "tasks",
    path: "tasks",
    enumRules: [
      { field: "taskType", values: taskTypes },
      { field: "priority", values: priorities },
      { field: "status", values: taskStatuses }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" },
      { field: "projectId", resource: "projects" },
      { field: "targetId", resource: "cold-targets" },
      { field: "caseId", resource: "content" }
    ]
  },
  {
    name: "documents",
    path: "documents",
    enumRules: [
      { field: "documentStatus", values: documentStatuses },
      { field: "language", values: languages }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" },
      { field: "projectId", resource: "projects" }
    ]
  },
  {
    name: "content",
    path: "content",
    enumRules: [
      { field: "languageSource", values: languages },
      { field: "status", values: contentStatuses }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" },
      { field: "projectId", resource: "projects" }
    ]
  },
  {
    name: "feedback-items",
    path: "feedback-items",
    enumRules: [
      { field: "source", values: feedbackSources },
      { field: "requestType", values: feedbackRequestTypes },
      { field: "priority", values: feedbackPriorities },
      { field: "status", values: feedbackStatuses }
    ],
    relationshipRules: []
  },
  {
    name: "playbooks",
    path: "playbooks",
    enumRules: [
      { field: "status", values: playbookStatuses },
      { field: "safetyMode", values: playbookSafetyModes }
    ],
    relationshipRules: []
  },
  {
    name: "message-templates",
    path: "message-templates",
    enumRules: [
      { field: "language", values: languages },
      { field: "status", values: messageTemplateStatuses },
      { field: "safetyMode", values: playbookSafetyModes }
    ],
    relationshipRules: [{ field: "playbookId", resource: "playbooks" }]
  },
  {
    name: "research-notes",
    path: "research-notes",
    enumRules: [{ field: "status", values: researchStatuses }],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" }
    ]
  },
  {
    name: "action-plans",
    path: "action-plans",
    enumRules: [
      { field: "status", values: actionPlanStatuses },
      { field: "safetyMode", values: playbookSafetyModes }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" }
    ]
  },
  {
    name: "scheduled-actions",
    path: "scheduled-actions",
    enumRules: [
      { field: "actionType", values: scheduledActionTypes },
      { field: "status", values: scheduledActionStatuses },
      { field: "safetyMode", values: playbookSafetyModes }
    ],
    relationshipRules: [
      { field: "clientId", resource: "clients" },
      { field: "leadId", resource: "leads" }
    ]
  }
];

export function validateResourceInput(
  definition: CrmResourceDefinition,
  store: CrmStore,
  input: CrmRecord,
  relationshipExists: (resource: ResourceName, id: string) => boolean = (resource, id) => store.has(resource, id)
): HttpError | undefined {
  for (const rule of definition.enumRules) {
    const value = input[rule.field];

    if (value !== undefined && !rule.values.includes(String(value))) {
      return createHttpError(400, "invalid_enum", `${rule.field} must be one of: ${rule.values.join(", ")}`);
    }
  }

  for (const rule of definition.relationshipRules) {
    const value = input[rule.field];

    if (typeof value === "string" && value.length > 0 && !relationshipExists(rule.resource, value)) {
      return createHttpError(400, "invalid_relationship", `${rule.field} must reference an existing ${rule.resource} record`);
    }
  }

  return undefined;
}
