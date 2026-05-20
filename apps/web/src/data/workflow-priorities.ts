export type WorkflowPriority = {
  id: "visual-l01-l04" | "workflow-actions-l01-l04" | "integrations-ai";
  title: string;
  scope: string;
};

const navigationSubtitles: Record<string, string> = {
  Leads: "L01 intake, pricing, KP, follow-up, and conversion into project work.",
  Projects: "L03 workspace setup, project links, team roles, and readiness checklist.",
  "Cold Targets": "L02 outreach cadence, response logging, and conversion readiness.",
  Content: "L04 content cases from idea and transcript through review, schedule, and publication.",
  Clients: "Client context, language, source, and relationship history.",
  Activities: "Operational log across leads, cold outreach, projects, and content.",
  Tasks: "Daily execution queue for follow-ups, reviews, setup, and publication.",
  Documents: "KP documents, contracts, invoices, and delivery status.",
  "Price Table": "Standard pricing reference for BGF-based offer generation.",
  Playbooks: "Workflow descriptions and editable communication templates.",
  Schedule: "Planned actions and review-first automation queue.",
  Feedback: "Support intake and product improvement signals."
};

export const implementationPriorities: WorkflowPriority[] = [
  {
    id: "visual-l01-l04",
    title: "Visual polish for L01-L04",
    scope: "Compact workflow metrics, calmer controls, mobile readability, and cleaner lead/detail surfaces."
  },
  {
    id: "workflow-actions-l01-l04",
    title: "Workflow action ergonomics",
    scope: "Make the L01-L04 action paths easier to scan and safer to execute from tables and modals."
  },
  {
    id: "integrations-ai",
    title: "AI and integrations",
    scope: "Telegram, OpenAI parsing, and broader automation after the core workflows feel usable."
  }
];

export function getNavigationSubtitle(item: string): string {
  return navigationSubtitles[item] ?? "CRM workspace for Reyzbikh Architekten operations.";
}
