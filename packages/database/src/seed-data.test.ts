import { describe, expect, it } from "vitest";
import { feedbackPriorities, feedbackRequestTypes, feedbackSources, feedbackStatuses, leadStatuses, projectStatuses } from "./enums";
import { sampleClients, sampleFeedbackItems, sampleLeads, sampleProjects } from "./seed-data";

describe("seed data", () => {
  it("links every sample lead to an existing client", () => {
    const clientIds = new Set(sampleClients.map((client) => client.id));

    expect(sampleLeads.every((lead) => clientIds.has(lead.clientId))).toBe(true);
  });

  it("uses normalized lead and project statuses", () => {
    expect(sampleLeads.every((lead) => leadStatuses.includes(lead.status))).toBe(true);
    expect(sampleProjects.every((project) => projectStatuses.includes(project.status))).toBe(true);
  });

  it("uses normalized feedback intake values", () => {
    expect(sampleFeedbackItems.every((item) => feedbackSources.includes(item.source))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackRequestTypes.includes(item.requestType))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackPriorities.includes(item.priority))).toBe(true);
    expect(sampleFeedbackItems.every((item) => feedbackStatuses.includes(item.status))).toBe(true);
  });
});
