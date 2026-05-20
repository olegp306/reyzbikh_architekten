import type { LeadEvent } from "./sample-crm";

export const leadDetailTabs = ["Activities", "Tasks", "Documents", "Research", "Plans"] as const;
export type LeadDetailTab = (typeof leadDetailTabs)[number];

const eventTypeByTab: Record<LeadDetailTab, LeadEvent["type"]> = {
  Activities: "activity",
  Tasks: "task",
  Documents: "document",
  Research: "research",
  Plans: "plan"
};

export function filterLeadDetailEvents(events: LeadEvent[], tab: LeadDetailTab): LeadEvent[] {
  return events.filter((event) => event.type === eventTypeByTab[tab]);
}

export function createLeadDetailTabCounts(events: LeadEvent[]): Record<LeadDetailTab, number> {
  return {
    Activities: filterLeadDetailEvents(events, "Activities").length,
    Tasks: filterLeadDetailEvents(events, "Tasks").length,
    Documents: filterLeadDetailEvents(events, "Documents").length,
    Research: filterLeadDetailEvents(events, "Research").length,
    Plans: filterLeadDetailEvents(events, "Plans").length
  };
}
