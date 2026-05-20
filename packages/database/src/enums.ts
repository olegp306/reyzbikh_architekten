export const clientTypes = ["private", "bautraeger", "partner", "supplier", "authority", "unknown"] as const;
export type ClientType = (typeof clientTypes)[number];

export const languages = ["RU", "DE", "EN", "mixed", "unknown"] as const;
export type Language = (typeof languages)[number];

export const leadTemperatures = ["cold", "warm", "hot", "unknown"] as const;
export type LeadTemperature = (typeof leadTemperatures)[number];

export const requestTypes = [
  "efh_standard",
  "efh_bauvoranfrage",
  "bautraeger_mfh",
  "renovation",
  "consultation",
  "content_opportunity",
  "other"
] as const;
export type RequestType = (typeof requestTypes)[number];

export const leadStatuses = [
  "new",
  "needs_info",
  "kp_manual",
  "kp_draft_created",
  "kp_review",
  "kp_sent",
  "followup_due",
  "thinking",
  "contract_requested",
  "won",
  "lost",
  "archived"
] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export const leadOutcomes = ["contract", "declined", "thinking", "no_response", "not_fit", "duplicate", "referred", "unknown"] as const;
export type LeadOutcome = (typeof leadOutcomes)[number];

export const projectStatuses = [
  "draft",
  "contract_sent",
  "contract_signed",
  "deposit_due",
  "active",
  "paused",
  "lp3_in_progress",
  "lp3_approved",
  "lp4_in_progress",
  "submitted_to_bauamt",
  "waiting_bauamt",
  "completed",
  "cancelled",
  "archived"
] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export const projectPhases = [
  "negotiation",
  "ecosystem",
  "client_onboarding",
  "analysis",
  "file_preparation",
  "first_sketch",
  "first_presentation",
  "first_revisions",
  "second_iteration",
  "sketch_approval",
  "genehmigung_package",
  "contract_closeout"
] as const;
export type ProjectPhase = (typeof projectPhases)[number];

export const milestoneStatuses = ["not_due", "invoice_ready", "invoice_sent", "paid", "overdue", "waived"] as const;
export type MilestoneStatus = (typeof milestoneStatuses)[number];

export const taskStatuses = ["open", "waiting", "in_progress", "done", "cancelled", "blocked", "deferred"] as const;
export type TaskStatus = (typeof taskStatuses)[number];

export const taskTypes = [
  "follow_up",
  "manual_review",
  "send_kp",
  "send_contract",
  "check_payment",
  "collect_documents",
  "create_project_workspace",
  "cadence_touch",
  "content_review",
  "publish",
  "project_check",
  "other"
] as const;
export type TaskType = (typeof taskTypes)[number];

export const activityTypes = [
  "telegram",
  "whatsapp",
  "email",
  "call",
  "meeting",
  "linkedin",
  "document_created",
  "document_sent",
  "payment",
  "followup",
  "publication",
  "system_note",
  "manual_note"
] as const;
export type ActivityType = (typeof activityTypes)[number];

export const activityDirections = ["inbound", "outbound", "internal", "system"] as const;
export type ActivityDirection = (typeof activityDirections)[number];

export const documentTypes = [
  "honorarangebot",
  "architektenvertrag",
  "honorartabelle",
  "invoice",
  "payment_confirmation",
  "vollmacht",
  "unterlagenliste",
  "fragenkatalog",
  "project_analysis",
  "meeting_protocol",
  "bauantrag",
  "baubeschreibung",
  "export_pdfa",
  "other"
] as const;
export type DocumentType = (typeof documentTypes)[number];

export const documentStatuses = ["template", "draft", "review", "approved", "sent", "signed", "paid", "submitted", "obsolete", "archived"] as const;
export type DocumentStatus = (typeof documentStatuses)[number];

export const projectRoles = [
  "main_architect",
  "draftsperson",
  "consultant",
  "informed",
  "assistant",
  "client_owner",
  "bautraeger_contact",
  "specialist"
] as const;
export type ProjectRole = (typeof projectRoles)[number];

export const contentStatuses = ["idea", "transcribed", "drafted", "needs_visuals", "review", "scheduled", "published", "archived", "discarded"] as const;
export type ContentStatus = (typeof contentStatuses)[number];

export const contentTypes = [
  "client_story",
  "architectural_observation",
  "technical_solution",
  "professional_thought",
  "personal_writerly",
  "case_study",
  "other"
] as const;
export type ContentType = (typeof contentTypes)[number];

export const channels = ["instagram_ru", "threads_ru", "telegram_ru", "linkedin_de", "linkedin_en", "website_blog", "youtube", "xing"] as const;
export type Channel = (typeof channels)[number];

export const coldOutcomes = [
  "not_started",
  "active",
  "responded_interested",
  "responded_later",
  "responded_existing_architect",
  "responded_no",
  "silent_8_touches",
  "archived_permanent",
  "archived_review_later"
] as const;
export type ColdOutcome = (typeof coldOutcomes)[number];

export const priorities = ["low", "medium", "high", "urgent"] as const;
export type Priority = (typeof priorities)[number];

export const feedbackSources = ["in_app", "telegram", "email", "support"] as const;
export type FeedbackSource = (typeof feedbackSources)[number];

export const feedbackRequestTypes = ["feature", "bug", "ux_pain", "question", "automation_idea"] as const;
export type FeedbackRequestType = (typeof feedbackRequestTypes)[number];

export const feedbackPriorities = ["low", "medium", "high", "urgent"] as const;
export type FeedbackPriority = (typeof feedbackPriorities)[number];

export const feedbackStatuses = ["new", "triaged", "planned", "implemented", "declined"] as const;
export type FeedbackStatus = (typeof feedbackStatuses)[number];

export const playbookStatuses = ["draft", "active", "paused", "archived"] as const;
export type PlaybookStatus = (typeof playbookStatuses)[number];

export const playbookSafetyModes = ["review_required", "task_only", "manual_send", "auto_allowed_later"] as const;
export type PlaybookSafetyMode = (typeof playbookSafetyModes)[number];

export const messageTemplateStatuses = ["draft", "active", "archived"] as const;
export type MessageTemplateStatus = (typeof messageTemplateStatuses)[number];

export const researchStatuses = ["draft", "reviewed", "used", "stale"] as const;
export type ResearchStatus = (typeof researchStatuses)[number];

export const actionPlanStatuses = ["draft", "approved", "scheduled", "completed", "paused", "archived"] as const;
export type ActionPlanStatus = (typeof actionPlanStatuses)[number];

export const scheduledActionTypes = ["follow_up", "research_check", "message_draft", "task_review"] as const;
export type ScheduledActionType = (typeof scheduledActionTypes)[number];

export const scheduledActionStatuses = ["draft", "scheduled", "paused", "completed", "cancelled"] as const;
export type ScheduledActionStatus = (typeof scheduledActionStatuses)[number];
