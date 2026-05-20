import { describe, expect, it } from "vitest";
import { leadStatuses, projectStatuses } from "./enums";
import { sampleClients, sampleLeads, sampleProjects } from "./seed-data";

describe("seed data", () => {
  it("links every sample lead to an existing client", () => {
    const clientIds = new Set(sampleClients.map((client) => client.id));

    expect(sampleLeads.every((lead) => clientIds.has(lead.clientId))).toBe(true);
  });

  it("uses normalized lead and project statuses", () => {
    expect(sampleLeads.every((lead) => leadStatuses.includes(lead.status))).toBe(true);
    expect(sampleProjects.every((project) => projectStatuses.includes(project.status))).toBe(true);
  });
});
