import type {
  ActivityDirection,
  ActivityType,
  ActionPlanStatus,
  ClientType,
  ColdOutcome,
  ContentStatus,
  ContentType,
  DocumentStatus,
  DocumentType,
  FeedbackPriority,
  FeedbackRequestType,
  FeedbackSource,
  FeedbackStatus,
  Language,
  LeadOutcome,
  LeadStatus,
  LeadTemperature,
  MessageTemplateStatus,
  MilestoneStatus,
  PlaybookSafetyMode,
  PlaybookStatus,
  Priority,
  ProjectPhase,
  ProjectRole,
  ProjectStatus,
  ResearchStatus,
  RequestType,
  ScheduledActionStatus,
  ScheduledActionType,
  TaskStatus,
  TaskType
} from "./enums";

export type SampleClient = {
  id: string;
  createdDate: string;
  name: string;
  clientType: ClientType;
  language: Language;
  whatsapp?: string;
  email?: string;
  phone?: string;
  address?: string;
  source: string;
  referredBy?: string;
  notes?: string;
};

export type SampleLead = {
  id: string;
  clientId: string;
  createdDate: string;
  temperature: LeadTemperature;
  requestType: RequestType;
  urgency: Priority;
  bgfM2?: number;
  wohnflaecheM2?: number;
  projectAddress?: string;
  isStandard: boolean;
  status: LeadStatus;
  outcome: LeadOutcome;
  rawInput?: string;
  preferredLanguage: Language;
  detectedLanguage: Language;
  replyLanguage: Language;
  leadIntelligence: {
    summary: string;
    clientProfile: string;
    requestUnderstanding: string;
    knownFacts: string;
    missingInformation: string;
    risksOrFlags: string;
    suggestedNextReply: string;
    internalPromptNotes: string;
  };
  missingData?: string;
  kpLink?: string;
  kpSentDate?: string;
  followupDate?: string;
  projectId?: string;
};

export type SampleProject = {
  id: string;
  clientId: string;
  leadId: string;
  projectName: string;
  projectAddress: string;
  bgfM2: number;
  wohnflaecheM2: number;
  projectType: RequestType;
  lphScope: string;
  hasBauvoranfrage: boolean;
  hasDenkmalschutz: boolean;
  hasBefreiung: boolean;
  totalNetEur: number;
  totalGrossEur: number;
  contractDate: string;
  milestone1Status: MilestoneStatus;
  milestone2Status: MilestoneStatus;
  milestone3Status: MilestoneStatus;
  currentPhase: ProjectPhase;
  status: ProjectStatus;
};

export type SampleColdTarget = {
  id: string;
  companyName: string;
  website: string;
  region: string;
  address?: string;
  contactPerson?: string;
  contactRole?: string;
  email?: string;
  phone?: string;
  fitScore: number;
  priority: Priority;
  notesResearch: string;
  currentTouch: number;
  outcome: ColdOutcome;
};

export type SampleActivity = {
  id: string;
  createdAt: string;
  activityDate: string;
  relatedEntityType: string;
  relatedEntityId: string;
  clientId?: string;
  leadId?: string;
  projectId?: string;
  targetId?: string;
  caseId?: string;
  activityType: ActivityType;
  direction: ActivityDirection;
  channel: string;
  subject: string;
  summary: string;
  owner: string;
};

export type SampleTask = {
  id: string;
  createdAt: string;
  dueDate: string;
  owner: string;
  relatedEntityType: string;
  relatedEntityId: string;
  clientId?: string;
  leadId?: string;
  projectId?: string;
  targetId?: string;
  caseId?: string;
  taskType: TaskType;
  priority: Priority;
  title: string;
  description: string;
  sourceWorkflow: string;
  status: TaskStatus;
};

export type SampleDocument = {
  id: string;
  createdAt: string;
  documentDate: string;
  documentType: DocumentType;
  documentStatus: DocumentStatus;
  title: string;
  clientId?: string;
  leadId?: string;
  projectId?: string;
  templateSource?: string;
  fileLink?: string;
  version: string;
  language: Language;
  amountNetEur?: number;
  amountGrossEur?: number;
  owner: string;
};

export type SampleProjectTeamMember = {
  id: string;
  createdAt: string;
  projectId: string;
  clientId: string;
  personName: string;
  role: ProjectRole;
  email?: string;
  activeFrom: string;
};

export type SampleContentCase = {
  id: string;
  createdAt: string;
  caseDate: string;
  sourceType: string;
  clientId?: string;
  leadId?: string;
  projectId?: string;
  contentType: ContentType;
  coreIdea: string;
  voiceTranscript?: string;
  languageSource: Language;
  recommendedChannels: string;
  missingMaterials?: string;
  status: ContentStatus;
  owner: string;
};

export type SamplePriceRow = {
  id: string;
  year: number;
  bgfFrom: number;
  bgfTo: number;
  wohnflaecheApprox: string;
  lp13NetEur: number;
  lp4NetEur: number;
  totalNetEur: number;
  vat19Eur: number;
  totalGrossEur: number;
};

export type SampleFeedbackItem = {
  id: string;
  createdAt: string;
  source: FeedbackSource;
  userName: string;
  userContact?: string;
  appSection: string;
  entityType?: string;
  entityId?: string;
  rawText: string;
  summary: string;
  requestType: FeedbackRequestType;
  priority: FeedbackPriority;
  status: FeedbackStatus;
  lastUserActions: string;
  relatedFeedbackIds: string;
};

export type SamplePlaybook = {
  id: string;
  name: string;
  objective: string;
  trigger: string;
  steps: string;
  templates: string;
  requiredData: string;
  generatedOutputs: string;
  status: PlaybookStatus;
  safetyMode: PlaybookSafetyMode;
};

export type SampleResearchNote = {
  id: string;
  createdAt: string;
  leadId: string;
  clientId: string;
  source: string;
  sourceUrl?: string;
  signal: string;
  summary: string;
  suggestedHook: string;
  status: ResearchStatus;
};

export type SampleActionPlan = {
  id: string;
  createdAt: string;
  leadId: string;
  clientId: string;
  prompt: string;
  objective: string;
  steps: string;
  schedule: string;
  draftMessage: string;
  status: ActionPlanStatus;
  safetyMode: PlaybookSafetyMode;
};

export type SampleScheduledAction = {
  id: string;
  createdAt: string;
  scheduledFor: string;
  leadId: string;
  clientId: string;
  actionType: ScheduledActionType;
  channel: string;
  title: string;
  prompt: string;
  status: ScheduledActionStatus;
  safetyMode: PlaybookSafetyMode;
  approvalRequired: boolean;
};

export type SampleMessageTemplate = {
  id: string;
  name: string;
  playbookId: string;
  channel: string;
  language: Language;
  subject: string;
  body: string;
  variables: string;
  status: MessageTemplateStatus;
  safetyMode: PlaybookSafetyMode;
};

export const sampleClients: SampleClient[] = [
  {
    id: "C-2026-009",
    createdDate: "2026-05-10",
    name: "Fam. Mueller",
    clientType: "private",
    language: "DE",
    whatsapp: "+49 170 000000",
    email: "mueller@example.com",
    source: "referral",
    notes: "Standard EFH inquiry, prefers WhatsApp."
  },
  {
    id: "C-2026-010",
    createdDate: "2026-05-12",
    name: "Hausbauhaus GmbH",
    clientType: "bautraeger",
    language: "DE",
    email: "info@hausbauhaus.com",
    phone: "+49 861 16619225",
    source: "cold_outreach",
    notes: "Bautraeger partner profile, likely manual pricing."
  },
  {
    id: "C-2026-011",
    createdDate: "2026-05-14",
    name: "Fam. Ivanov",
    clientType: "private",
    language: "RU",
    source: "referral",
    notes: "Needs Bauvoranfrage clarification."
  }
];

export const sampleLeads: SampleLead[] = [
  {
    id: "L-2026-014",
    clientId: "C-2026-009",
    createdDate: "2026-05-10",
    temperature: "hot",
    requestType: "efh_standard",
    urgency: "high",
    bgfM2: 145,
    wohnflaecheM2: 110,
    projectAddress: "Chiemgau, exact address pending",
    isStandard: true,
    status: "kp_sent",
    outcome: "thinking",
    rawInput: "Client wants EFH LP1-4 offer.",
    preferredLanguage: "DE",
    detectedLanguage: "DE",
    replyLanguage: "DE",
    leadIntelligence: {
      summary: "Private EFH client has received an LP1-4 offer and is in the follow-up window.",
      clientProfile: "Private family planning a standard detached house near Chiemgau.",
      requestUnderstanding: "Needs a clear, concise follow-up after the KP was sent.",
      knownFacts: "BGF 145 m2; living area 110 m2; KP sent on 2026-05-13.",
      missingInformation: "Cadastral number, full client address, desired start date.",
      risksOrFlags: "Avoid asking for too many details at once; keep the next message focused.",
      suggestedNextReply: "Write in DE, ask for cadastral number and preferred start date, and keep WhatsApp tone concise.",
      internalPromptNotes: "Use DE, reference the sent KP, human review before sending."
    },
    missingData: "Cadastral number, full client address, desired start date",
    kpLink: "DOC-2026-018",
    kpSentDate: "2026-05-13",
    followupDate: "2026-05-20"
  },
  {
    id: "L-2026-015",
    clientId: "C-2026-010",
    createdDate: "2026-05-12",
    temperature: "warm",
    requestType: "bautraeger_mfh",
    urgency: "high",
    bgfM2: 310,
    isStandard: false,
    status: "kp_manual",
    outcome: "unknown",
    rawInput: "Bautraeger asks for LP1-4 partner support.",
    preferredLanguage: "DE",
    detectedLanguage: "DE",
    replyLanguage: "DE",
    leadIntelligence: {
      summary: "Developer lead is looking for LP1-4 partner capacity and needs manual qualification.",
      clientProfile: "Bautraeger partner profile with likely multi-family residential projects.",
      requestUnderstanding: "Clarify scope, site, phasing, and project complexity before pricing.",
      knownFacts: "Approximate BGF 310 m2; high urgency; manual pricing required.",
      missingInformation: "Scope, exact site, phasing, project complexity.",
      risksOrFlags: "Manual pricing is required; do not send standard KP.",
      suggestedNextReply: "Reply in DE and propose a compact qualification call before preparing a manual offer.",
      internalPromptNotes: "Use direct professional tone; create review task before any commercial promise."
    },
    missingData: "Scope, exact site, phasing, project complexity"
  },
  {
    id: "L-2026-016",
    clientId: "C-2026-011",
    createdDate: "2026-05-14",
    temperature: "warm",
    requestType: "efh_bauvoranfrage",
    urgency: "medium",
    bgfM2: 128,
    wohnflaecheM2: 96,
    isStandard: false,
    status: "needs_info",
    outcome: "unknown",
    rawInput: "Referral lead, needs feasibility check.",
    preferredLanguage: "RU",
    detectedLanguage: "RU",
    replyLanguage: "RU",
    leadIntelligence: {
      summary: "Russian-speaking referral lead needs a simple Bauvoranfrage feasibility explanation.",
      clientProfile: "Private client who likely needs guidance before understanding formal planning steps.",
      requestUnderstanding: "Explain Bauvoranfrage simply and collect only the essential site facts.",
      knownFacts: "BGF 128 m2; living area 96 m2; Bauvoranfrage request.",
      missingInformation: "Exact plot address, plot number, local constraints, and desired house scope.",
      risksOrFlags: "Avoid German legal jargon; separate feasibility from approval guarantees.",
      suggestedNextReply: "Reply in RU, explain Bauvoranfrage simply, and ask for plot address and plot number.",
      internalPromptNotes: "Use RU, warm explanatory tone, human review before sending."
    }
  }
];

export const sampleResearchNotes: SampleResearchNote[] = [
  {
    id: "RN-2026-001",
    createdAt: "2026-05-20T09:30:00.000Z",
    leadId: "L-2026-014",
    clientId: "C-2026-009",
    source: "linkedin",
    sourceUrl: "https://linkedin.example/fam-mueller",
    signal: "Client recently shared interest in sustainable timber construction.",
    summary: "Useful angle for the follow-up: connect LP1-4 planning with material choices and early cost clarity.",
    suggestedHook: "Mention that early LP1-2 decisions can protect the timber-construction budget before drawings go too far.",
    status: "reviewed"
  },
  {
    id: "RN-2026-002",
    createdAt: "2026-05-20T10:10:00.000Z",
    leadId: "L-2026-015",
    clientId: "C-2026-010",
    source: "website",
    sourceUrl: "https://hausbauhaus.example/projects",
    signal: "Developer publishes compact MFH references in Upper Bavaria.",
    summary: "Manual pricing should stress LP1-4 capacity, fast feasibility, and repeatable documentation.",
    suggestedHook: "Open with a short reference to their compact MFH pattern and offer a quick feasibility review.",
    status: "draft"
  },
  {
    id: "RN-2026-003",
    createdAt: "2026-05-20T10:45:00.000Z",
    leadId: "L-2026-016",
    clientId: "C-2026-011",
    source: "manual",
    signal: "Referral context suggests the family is unsure whether Bauvoranfrage is required.",
    summary: "Response should be in Russian and reduce uncertainty before requesting documents.",
    suggestedHook: "Start by explaining the Bauvoranfrage decision in plain Russian, then ask for address and plot details.",
    status: "reviewed"
  }
];

export const sampleActionPlans: SampleActionPlan[] = [
  {
    id: "AP-2026-001",
    createdAt: "2026-05-20T11:20:00.000Z",
    leadId: "L-2026-014",
    clientId: "C-2026-009",
    prompt: "Use the timber research hook, send a warm follow-up in German in three days, then check for new posts after ten days.",
    objective: "Personalized follow-up for Fam. Mueller without auto-sending.",
    steps: "Draft German follow-up; Schedule human review for 2026-05-23; Re-check public posts after 10 days; Create next reply suggestion if a relevant post appears",
    schedule: "Review on 2026-05-23; research check every 10 days",
    draftMessage: "Guten Tag Familie Mueller, ich wollte kurz nachfragen, ob die Holzbau-Richtung fuer Ihr EFH weiterhin im Fokus steht. Dann koennen wir die LP1-2 Schritte so strukturieren, dass Budget und Materialentscheidungen frueh zusammenpassen.",
    status: "draft",
    safetyMode: "review_required"
  },
  {
    id: "AP-2026-002",
    createdAt: "2026-05-20T11:35:00.000Z",
    leadId: "L-2026-015",
    clientId: "C-2026-010",
    prompt: "Offer the developer a compact feasibility review and keep the tone direct.",
    objective: "B2B outreach follow-up for MFH partner support.",
    steps: "Draft short email; Attach LP1-4 capacity note; Ask for site and phasing data",
    schedule: "Manual review today",
    draftMessage: "Hallo Hausbauhaus Team, Ihre kompakten MFH-Referenzen passen gut zu unserer LP1-4 Unterstuetzung. Wenn Sie mir Standort und grobe Phasen nennen, kann ich eine schnelle Machbarkeitseinschaetzung vorbereiten.",
    status: "draft",
    safetyMode: "review_required"
  },
  {
    id: "AP-2026-003",
    createdAt: "2026-05-20T11:50:00.000Z",
    leadId: "L-2026-016",
    clientId: "C-2026-011",
    prompt: "Reply in Russian, explain Bauvoranfrage simply, and ask only for address and plot details.",
    objective: "Reduce uncertainty for referral lead before requesting documents.",
    steps: "Draft Russian explanation; Ask for address; Ask for plot documents; Set follow-up task",
    schedule: "Review before sending",
    draftMessage: "Здравствуйте! Сначала коротко объясню: Bauvoranfrage нужна, когда есть сомнения по возможности строительства или параметрам участка. Пришлите, пожалуйста, адрес и данные участка, и мы сможем понять, нужен ли этот шаг.",
    status: "draft",
    safetyMode: "review_required"
  }
];

export const sampleScheduledActions: SampleScheduledAction[] = [
  {
    id: "SA-2026-001",
    createdAt: "2026-05-20T12:05:00.000Z",
    scheduledFor: "2026-05-26T08:30:00.000Z",
    leadId: "L-2026-014",
    clientId: "C-2026-009",
    actionType: "follow_up",
    channel: "email",
    title: "Review timber-informed follow-up",
    prompt: "Draft a concise German follow-up that mentions the timber hook and asks only for cadastral number and desired start date.",
    status: "scheduled",
    safetyMode: "review_required",
    approvalRequired: true
  },
  {
    id: "SA-2026-002",
    createdAt: "2026-05-20T12:15:00.000Z",
    scheduledFor: "2026-05-30T09:00:00.000Z",
    leadId: "L-2026-014",
    clientId: "C-2026-009",
    actionType: "research_check",
    channel: "public_research",
    title: "Check for new public client signals",
    prompt: "After explicit user approval, review provided public links for new posts and create a draft personalization hook if relevant.",
    status: "draft",
    safetyMode: "review_required",
    approvalRequired: true
  },
  {
    id: "SA-2026-003",
    createdAt: "2026-05-20T12:25:00.000Z",
    scheduledFor: "2026-05-22T10:00:00.000Z",
    leadId: "L-2026-016",
    clientId: "C-2026-011",
    actionType: "message_draft",
    channel: "telegram",
    title: "Draft RU Bauvoranfrage explanation",
    prompt: "Prepare a warm Russian explanation of Bauvoranfrage, ask for address and plot number only, and wait for human review.",
    status: "scheduled",
    safetyMode: "review_required",
    approvalRequired: true
  }
];

export const sampleMessageTemplates: SampleMessageTemplate[] = [
  {
    id: "MT-KP-FOLLOW-UP-DE",
    name: "KP follow-up German",
    playbookId: "PB-KP-FOLLOW-UP",
    channel: "email",
    language: "DE",
    subject: "Kurze Nachfrage zu unserem Angebot",
    body: "Guten Tag {{clientName}}, ich wollte kurz nachfragen, ob Sie Fragen zu unserem Angebot haben oder ob wir den naechsten Schritt vorbereiten sollen.",
    variables: "clientName,kpLink,followupDate",
    status: "active",
    safetyMode: "review_required"
  },
  {
    id: "MT-MISSING-DATA-RU",
    name: "Missing data Russian",
    playbookId: "PB-LEAD-INTAKE",
    channel: "telegram",
    language: "RU",
    subject: "Уточнение по проекту",
    body: "Здравствуйте, {{clientName}}! Чтобы корректно оценить следующий шаг, пришлите, пожалуйста: {{missingData}}.",
    variables: "clientName,missingData,projectAddress",
    status: "active",
    safetyMode: "review_required"
  },
  {
    id: "MT-RESEARCH-HOOK-EN",
    name: "Research hook English",
    playbookId: "PB-LEAD-RESEARCH",
    channel: "email",
    language: "EN",
    subject: "A thought on your project context",
    body: "Hi {{clientName}}, I noticed {{researchHook}} and thought it may be useful to connect this with the early planning scope.",
    variables: "clientName,researchHook,leadSummary",
    status: "draft",
    safetyMode: "task_only"
  }
];

export const sampleProjects: SampleProject[] = [
  {
    id: "P-2026-004",
    clientId: "C-2026-009",
    leadId: "L-2026-014",
    projectName: "Mueller EFH LP1-4",
    projectAddress: "Chiemgau",
    bgfM2: 145,
    wohnflaecheM2: 110,
    projectType: "efh_standard",
    lphScope: "LP1-4",
    hasBauvoranfrage: false,
    hasDenkmalschutz: false,
    hasBefreiung: false,
    totalNetEur: 8380,
    totalGrossEur: 9970,
    contractDate: "2026-05-18",
    milestone1Status: "paid",
    milestone2Status: "not_due",
    milestone3Status: "not_due",
    currentPhase: "ecosystem",
    status: "active"
  }
];

export const samplePriceRows: SamplePriceRow[] = [
  {
    id: "PRICE-2026-010",
    year: 2026,
    bgfFrom: 145,
    bgfTo: 149,
    wohnflaecheApprox: "~109-112",
    lp13NetEur: 5865,
    lp4NetEur: 2515,
    totalNetEur: 8380,
    vat19Eur: 1590,
    totalGrossEur: 9970
  },
  {
    id: "PRICE-2026-011",
    year: 2026,
    bgfFrom: 150,
    bgfTo: 154,
    wohnflaecheApprox: "~113-116",
    lp13NetEur: 5985,
    lp4NetEur: 2565,
    totalNetEur: 8550,
    vat19Eur: 1625,
    totalGrossEur: 10175
  }
];

export const sampleColdTargets: SampleColdTarget[] = [
  {
    id: "T-2026-001",
    companyName: "Projektbau Chiemgau GmbH",
    website: "https://www.projektbau-chiemgau.de",
    region: "Chiemgau",
    address: "Stephanskirchen",
    contactPerson: "Philipp Buerstlinger",
    contactRole: "Geschaeftsfuehrer",
    email: "info@projektbau-chiemgau.de",
    phone: "+49 8036 3019520",
    fitScore: 5,
    priority: "high",
    notesResearch: "Engineering and project development profile. Good fit for external LP1-4 planning capacity.",
    currentTouch: 0,
    outcome: "not_started"
  },
  {
    id: "T-2026-002",
    companyName: "Vario Wohnbau GmbH",
    website: "https://www.vario-wohnbau.de",
    region: "Chiemgau",
    address: "Traunstein",
    contactPerson: "Rolf Spar",
    contactRole: "Geschaeftsfuehrer",
    email: "info@vario-wohnbau.de",
    phone: "+49 861 4025",
    fitScore: 5,
    priority: "high",
    notesResearch: "Bautraeger for turnkey houses and apartments in Chiemgau.",
    currentTouch: 0,
    outcome: "not_started"
  }
];

export const sampleActivities: SampleActivity[] = [
  {
    id: "ACT-2026-001",
    createdAt: "2026-05-13T10:00:00.000Z",
    activityDate: "2026-05-13",
    relatedEntityType: "lead",
    relatedEntityId: "L-2026-014",
    clientId: "C-2026-009",
    leadId: "L-2026-014",
    activityType: "document_created",
    direction: "internal",
    channel: "system",
    subject: "KP generated from Price Table",
    summary: "Document DOC-2026-018 created from Angebot template. Human review required before send.",
    owner: "Katya"
  },
  {
    id: "ACT-2026-002",
    createdAt: "2026-05-13T14:00:00.000Z",
    activityDate: "2026-05-13",
    relatedEntityType: "lead",
    relatedEntityId: "L-2026-014",
    clientId: "C-2026-009",
    leadId: "L-2026-014",
    activityType: "whatsapp",
    direction: "outbound",
    channel: "whatsapp",
    subject: "KP sent via WhatsApp",
    summary: "Marked by Katya. Follow-up task created for 7 days later.",
    owner: "Katya"
  }
];

export const sampleTasks: SampleTask[] = [
  {
    id: "TASK-2026-001",
    createdAt: "2026-05-13T14:05:00.000Z",
    dueDate: "2026-05-20",
    owner: "Katya",
    relatedEntityType: "lead",
    relatedEntityId: "L-2026-014",
    clientId: "C-2026-009",
    leadId: "L-2026-014",
    taskType: "follow_up",
    priority: "high",
    title: "Follow up Fam. Mueller",
    description: "Check whether they want to proceed after KP.",
    sourceWorkflow: "L01",
    status: "open"
  }
];

export const sampleDocuments: SampleDocument[] = [
  {
    id: "DOC-2026-018",
    createdAt: "2026-05-13T10:00:00.000Z",
    documentDate: "2026-05-13",
    documentType: "honorarangebot",
    documentStatus: "sent",
    title: "Angebot LP1-4 Fam. Mueller",
    clientId: "C-2026-009",
    leadId: "L-2026-014",
    templateSource: "KP_Template_LP1-4",
    fileLink: "docs://offers/DOC-2026-018",
    version: "v1",
    language: "DE",
    amountNetEur: 8380,
    amountGrossEur: 9970,
    owner: "Katya"
  }
];

export const sampleProjectTeamMembers: SampleProjectTeamMember[] = [
  {
    id: "PT-2026-001",
    createdAt: "2026-05-18T09:00:00.000Z",
    projectId: "P-2026-004",
    clientId: "C-2026-009",
    personName: "Katya Reyzbikh",
    role: "informed",
    email: "ekaterina.reyzbikh@example.com",
    activeFrom: "2026-05-18"
  }
];

export const sampleContentCases: SampleContentCase[] = [
  {
    id: "CASE-2026-001",
    createdAt: "2026-05-19T09:00:00.000Z",
    caseDate: "2026-05-19",
    sourceType: "project_observation",
    projectId: "P-2026-004",
    contentType: "technical_solution",
    coreIdea: "How early BGF clarity prevents offer drift.",
    languageSource: "RU",
    recommendedChannels: "telegram_ru,linkedin_de",
    missingMaterials: "Plan screenshot",
    status: "idea",
    owner: "Katya"
  }
];

export const sampleFeedbackItems: SampleFeedbackItem[] = [
  {
    id: "FB-2026-001",
    createdAt: "2026-05-20T10:30:00.000Z",
    source: "in_app",
    userName: "Katya",
    userContact: "katya@example.com",
    appSection: "Leads",
    entityType: "lead",
    entityId: "L-2026-014",
    rawText: "It would be useful to see the client's language near the lead status before writing a reply.",
    summary: "Show client language prominently on the lead detail card.",
    requestType: "ux_pain",
    priority: "high",
    status: "new",
    lastUserActions: "Opened Leads, selected L-2026-014, reviewed detail panel.",
    relatedFeedbackIds: ""
  },
  {
    id: "FB-2026-002",
    createdAt: "2026-05-20T11:15:00.000Z",
    source: "support",
    userName: "Oleg",
    userContact: "telegram:@olegp306",
    appSection: "Playbooks",
    rawText: "I want to describe a custom client approach by voice and let CRM turn it into tasks and draft messages.",
    summary: "Create prompt-to-playbook drafts for client-specific strategy workflows.",
    requestType: "automation_idea",
    priority: "medium",
    status: "triaged",
    lastUserActions: "Discussed strategy prompt and workflow studio concept.",
    relatedFeedbackIds: "FB-2026-001"
  }
];

export const samplePlaybooks: SamplePlaybook[] = [
  {
    id: "PB-LEAD-INTAKE",
    name: "Lead Intake",
    objective: "Turn unstructured inbound interest into a structured lead, missing-info list, and next task.",
    trigger: "Manual lead creation or future Telegram/email intake.",
    steps: "Capture raw input; detect language; extract client/request facts; classify request type; create missing-info checklist; create review task.",
    templates: "First response; missing information request; internal review note.",
    requiredData: "rawInput, clientId, preferredLanguage, requestType, bgfM2, projectAddress",
    generatedOutputs: "Lead draft, AI summary, missing information, follow-up task",
    status: "active",
    safetyMode: "review_required"
  },
  {
    id: "PB-KP-FOLLOW-UP",
    name: "KP Follow-up",
    objective: "Keep sent offers from going cold by creating review-first follow-up tasks and draft messages.",
    trigger: "Lead status changes to kp_sent or followupDate becomes due.",
    steps: "Log KP sent; create follow-up task; draft language-matched message; update lead outcome after response.",
    templates: "7-day follow-up; 14-day soft check-in; close-loop note.",
    requiredData: "leadId, clientName, kpSentDate, followupDate, replyLanguage",
    generatedOutputs: "Task, activity, draft reply",
    status: "active",
    safetyMode: "review_required"
  },
  {
    id: "PB-COLD-OUTREACH",
    name: "Cold Outreach",
    objective: "Run a controlled Bautraeger outreach cadence and convert interested targets into clients and leads.",
    trigger: "Cold target is selected for cadence or marked interested.",
    steps: "Review target; draft first touch; schedule next touch; log response; convert interested target.",
    templates: "Initial email; LinkedIn touch; response follow-up.",
    requiredData: "companyName, region, contactPerson, fitScore, priority, notesResearch",
    generatedOutputs: "Cadence task, activity log, converted client and lead",
    status: "active",
    safetyMode: "review_required"
  },
  {
    id: "PB-LEAD-RESEARCH",
    name: "Lead Research",
    objective: "Collect public context and personalization hooks for a lead without autonomous outreach.",
    trigger: "User clicks Research Lead or provided URLs are available.",
    steps: "Build research questions; inspect provided public links; summarize context; propose personalization hooks; flag uncertainty.",
    templates: "Research summary; personalized reply hook; risk note.",
    requiredData: "clientName, companyName, website, linkedInUrl, rawInput",
    generatedOutputs: "Research summary, source links, draft reply hook",
    status: "draft",
    safetyMode: "task_only"
  },
  {
    id: "PB-CLIENT-STRATEGY",
    name: "Client Strategy",
    objective: "Convert a human-described approach into a task plan and draft client message.",
    trigger: "User enters or dictates a strategy prompt on a client or lead.",
    steps: "Parse objective; choose channel; choose language; suggest timing; draft message; create review task.",
    templates: "Client-specific email; Telegram reply; internal strategy note.",
    requiredData: "strategyPrompt, clientProfile, leadSummary, replyLanguage, researchHooks",
    generatedOutputs: "Strategy draft, task, message draft",
    status: "draft",
    safetyMode: "review_required"
  },
  {
    id: "PB-FEEDBACK-INTAKE",
    name: "Product Feedback Intake",
    objective: "Capture user improvement ideas with screen context and turn them into product signals.",
    trigger: "User submits in-app feedback or future support/Telegram feedback arrives.",
    steps: "Capture raw feedback; attach screen context; classify request type; assign priority; group with related signals.",
    templates: "Feedback acknowledgement; implementation brief; support follow-up question.",
    requiredData: "rawText, appSection, userName, lastUserActions",
    generatedOutputs: "Feedback item, triage summary, implementation brief draft",
    status: "active",
    safetyMode: "review_required"
  }
];
