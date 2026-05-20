export type DashboardMetric = {
  label: string;
  value: string;
  hint: string;
};

export type LeadRow = {
  id: string;
  client: string;
  meta: string;
  request: string;
  bgf: string;
  status: "New" | "KP draft" | "KP sent" | "Manual price" | "Needs info" | "Converted" | "Lost";
  statusTone: "sent" | "hot" | "active" | "project" | "lost";
  nextTask: string;
  nextTaskDate: string;
  owner: string;
  selected?: boolean;
};

export type LeadField = {
  label: string;
  value: string;
  full?: boolean;
};

export type LeadEvent = {
  type: "activity" | "task" | "document" | "project" | "research" | "plan";
  id?: string;
  status?: string;
  title: string;
  description: string;
};

export const dashboardMetrics: DashboardMetric[] = [
  { label: "Hot leads", value: "4", hint: "2 need KP review" },
  { label: "Follow-up today", value: "7", hint: "Telegram + email drafts" },
  { label: "Projects active", value: "12", hint: "3 in LP4" },
  { label: "Cold cadence", value: "11", hint: "2 ready this week" },
  { label: "Open tasks", value: "29", hint: "5 overdue" }
];

export const leadRows: LeadRow[] = [
  {
    id: "L-2026-014",
    client: "Fam. Mueller",
    meta: "DE · WhatsApp",
    request: "EFH standard",
    bgf: "145 m2",
    status: "KP sent",
    statusTone: "sent",
    nextTask: "Follow-up",
    nextTaskDate: "20.05",
    owner: "Katya",
    selected: true
  },
  {
    id: "L-2026-015",
    client: "Hausbauhaus GmbH",
    meta: "Bautraeger",
    request: "Bautraeger MFH",
    bgf: "310 m2",
    status: "Manual price",
    statusTone: "hot",
    nextTask: "Clarify scope",
    nextTaskDate: "Today",
    owner: "Katya"
  },
  {
    id: "L-2026-016",
    client: "Fam. Ivanov",
    meta: "RU · referral",
    request: "EFH Bauvoranfrage",
    bgf: "128 m2",
    status: "Needs info",
    statusTone: "active",
    nextTask: "Ask docs",
    nextTaskDate: "Tomorrow",
    owner: "Assistant"
  },
  {
    id: "L-2026-017",
    client: "Projektbau Chiemgau",
    meta: "Cold target",
    request: "LP1-4 partner",
    bgf: "-",
    status: "Converted",
    statusTone: "project",
    nextTask: "Create project",
    nextTaskDate: "After call",
    owner: "Katya"
  }
];

export const selectedLead = {
  title: "L-2026-014 · Fam. Mueller",
  subtitle: "Standard EFH · LP 1-4 · KP already sent",
  status: "KP sent",
  intelligence: {
    preferredLanguage: "DE",
    detectedLanguage: "DE",
    replyLanguage: "DE",
    originalInput: "Client wants EFH LP1-4 offer.",
    summary: "Private EFH client has received an LP1-4 offer and is in the follow-up window.",
    clientProfile: "Private family planning a standard detached house near Chiemgau.",
    requestUnderstanding: "Needs a clear, concise follow-up after the KP was sent.",
    knownFacts: "BGF 145 m2; living area 110 m2; KP sent on 2026-05-13.",
    missingInformation: "Cadastral number, full client address, desired start date.",
    risksOrFlags: "Avoid asking for too many details at once; keep the next message focused.",
    suggestedNextReply: "Write in DE, ask for cadastral number and preferred start date, and keep WhatsApp tone concise.",
    sourcePrompt: "Use DE, reference the sent KP, human review before sending.",
    importantFacts: ["Request: EFH standard", "BGF: 145 m2", "Missing: Cadastral number", "Client note: Standard EFH inquiry, prefers WhatsApp."],
    suggestedApproach: "Write in DE, ask for cadastral number and preferred start date, and keep WhatsApp tone concise."
  },
  fields: [
    { label: "Client", value: "C-2026-009 · Fam. Mueller" },
    { label: "Language", value: "DE" },
    { label: "BGF", value: "145 m2" },
    { label: "Wohnflaeche", value: "~109-112 m2" },
    { label: "Total netto", value: "8.380 EUR" },
    { label: "Total brutto", value: "9.970 EUR" },
    { label: "Project address", value: "Chiemgau, exact address pending", full: true },
    { label: "Missing data", value: "Cadastral number, full client address, desired start date", full: true }
  ] satisfies LeadField[]
};

export const selectedLeadEvents: LeadEvent[] = [
  {
    type: "document",
    title: "KP generated from Price Table",
    description: "Document DOC-2026-018 created from Angebot template. Human review required before send."
  },
  {
    type: "activity",
    title: "KP sent via WhatsApp",
    description: "Marked by Katya. Follow-up task created for 7 days later."
  },
  {
    type: "task",
    title: "Follow-up due today",
    description: "Draft response prepared in German. Outcome choices: contract, declined, thinking."
  }
];
