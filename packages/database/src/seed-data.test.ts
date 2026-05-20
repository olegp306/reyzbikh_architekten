import { describe, expect, it } from "vitest";
import {
  actionPlanStatuses,
  feedbackPriorities,
  feedbackRequestTypes,
  feedbackSources,
  feedbackStatuses,
  languages,
  leadStatuses,
  messageTemplateStatuses,
  playbookSafetyModes,
  playbookStatuses,
  projectStatuses,
  researchStatuses,
  scheduledActionStatuses,
  scheduledActionTypes
} from "./enums";
import {
  sampleActionPlans,
  sampleClients,
  sampleFeedbackItems,
  sampleLeads,
  sampleMessageTemplates,
  samplePlaybooks,
  sampleProjects,
  sampleResearchNotes,
  sampleScheduledActions
} from "./seed-data";

describe("seed data", () => {
  it("links every sample lead to an existing client", () => {
    const clientIds = new Set(sampleClients.map((client) => client.id));

    expect(sampleLeads.every((lead) => clientIds.has(lead.clientId))).toBe(true);
  });

  it("uses normalized lead and project statuses", () => {
    expect(sampleLeads.every((lead) => leadStatuses.includes(lead.status))).toBe(true);
    expect(sampleProjects.every((project) => projectStatuses.includes(project.status))).toBe(true);
  });

  it("keeps lead language context and intelligence separate from raw input", () => {
    expect(
      sampleLeads.every(
        (lead) =>
          lead.rawInput &&
          lead.preferredLanguage &&
          languages.includes(lead.preferredLanguage) &&
          lead.detectedLanguage &&
          languages.includes(lead.detectedLanguage) &&
          lead.replyLanguage &&
          languages.includes(lead.replyLanguage) &&
          lead.leadIntelligence.summary.length > 0 &&
          lead.leadIntelligence.suggestedNextReply.length > 0
      )
    ).toBe(true);
  });

  it("uses normalized feedback intake values", () => {
    expect(sampleFeedbackItems.every((item) => feedbackSources.includes(item.source))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackRequestTypes.includes(item.requestType))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackPriorities.includes(item.priority))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackStatuses.includes(item.status))).toBe(true);
  });

  it("uses normalized playbook values and complete workflow descriptions", () => {
    expect(samplePlaybooks).toHaveLength(6);
    expect(samplePlaybooks.every((playbook) => playbookStatuses.includes(playbook.status))).toBe(true);
    expect(samplePlaybooks.every((playbook) => playbookSafetyModes.includes(playbook.safetyMode))).toBe(true);
    expect(samplePlaybooks.every((playbook) => playbook.steps.length > 0 && playbook.templates.length > 0)).toBe(true);
  });

  it("uses editable message templates for visible workflow copy", () => {
    expect(sampleMessageTemplates).toHaveLength(3);
    expect(sampleMessageTemplates.every((template) => messageTemplateStatuses.includes(template.status))).toBe(true);
    expect(sampleMessageTemplates.every((template) => template.subject.length > 0 && template.body.length > 0)).toBe(true);
    expect(sampleMessageTemplates.every((template) => template.variables.length > 0)).toBe(true);
  });

  it("links research notes to leads and uses normalized statuses", () => {
    const leadIds = new Set(sampleLeads.map((lead) => lead.id));

    expect(sampleResearchNotes).toHaveLength(3);
    expect(sampleResearchNotes.every((note) => leadIds.has(note.leadId))).toBe(true);
    expect(sampleResearchNotes.every((note) => researchStatuses.includes(note.status))).toBe(true);
    expect(sampleResearchNotes.every((note) => note.signal.length > 0 && note.suggestedHook.length > 0)).toBe(true);
  });

  it("links action plans to leads and keeps review-first execution details", () => {
    const leadIds = new Set(sampleLeads.map((lead) => lead.id));

    expect(sampleActionPlans).toHaveLength(3);
    expect(sampleActionPlans.every((plan) => leadIds.has(plan.leadId))).toBe(true);
    expect(sampleActionPlans.every((plan) => actionPlanStatuses.includes(plan.status))).toBe(true);
    expect(sampleActionPlans.every((plan) => plan.safetyMode === "review_required")).toBe(true);
    expect(sampleActionPlans.every((plan) => plan.prompt.length > 0 && plan.steps.length > 0 && plan.draftMessage.length > 0)).toBe(true);
  });

  it("links scheduled actions to leads and keeps approval gates explicit", () => {
    const leadIds = new Set(sampleLeads.map((lead) => lead.id));
    const clientIds = new Set(sampleClients.map((client) => client.id));

    expect(sampleScheduledActions).toHaveLength(3);
    expect(sampleScheduledActions.every((action) => leadIds.has(action.leadId))).toBe(true);
    expect(sampleScheduledActions.every((action) => clientIds.has(action.clientId))).toBe(true);
    expect(sampleScheduledActions.every((action) => scheduledActionTypes.includes(action.actionType))).toBe(true);
    expect(sampleScheduledActions.every((action) => scheduledActionStatuses.includes(action.status))).toBe(true);
    expect(sampleScheduledActions.every((action) => action.safetyMode === "review_required")).toBe(true);
    expect(sampleScheduledActions.every((action) => action.approvalRequired === true)).toBe(true);
    expect(sampleScheduledActions.every((action) => action.prompt.length > 0 && action.title.length > 0)).toBe(true);
  });
});
