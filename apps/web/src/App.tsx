import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  approveActionPlan,
  createLead,
  createActionPlanFromPrompt,
  createLeadExportPath,
  generateKpDraft,
  createResearchNoteFromBrief,
  createTaskPlanFromPrompt,
  completeTask,
  importCrmJson,
  loadCrmViewModelForLead,
  previewLeadPrice,
  registerKpDocument,
  requestLeadMissingInfo,
  sendKp,
  updateLead,
  type CreateLeadInput,
  type CrmViewModel,
  type ImportCrmResult
} from "./data/api-crm";
import {
  createLeadListQuery,
  createLeadPagination,
  createLeadTableSummary,
  createVisibleLeadRows,
  hasActiveLeadControls,
  leadFilterOptions,
  leadPageSizeOptions,
  leadSortOptions,
  type LeadFilter,
  type LeadPageSize,
  type LeadSort
} from "./data/lead-filters";
import { createLeadDetailTabCounts, filterLeadDetailEvents, leadDetailTabs, type LeadDetailTab } from "./data/lead-detail-tabs";
import {
  createContentCase,
  createContentExportPath,
  draftContentCase,
  loadContentListViewModel,
  publishContentCase,
  scheduleContentCase,
  submitContentCaseForReview,
  type ContentListQuery,
  type ContentListViewModel
} from "./data/api-content";
import { createDocumentExportPath, loadDocumentListViewModel, type DocumentListQuery, type DocumentListViewModel } from "./data/api-documents";
import {
  coldTouchActions,
  assignProjectTeamMember,
  convertColdTarget,
  loadEntityWorkspaceViewModel,
  loadProjectWorkspaceReadiness,
  logColdTargetTouch,
  recordColdTargetResponse,
  saveProjectWorkspaceLinks,
  type EntityWorkspaceName,
  type EntityWorkspaceViewModel
} from "./data/api-entity-workspaces";
import { createFeedback, loadFeedbackInboxViewModel, type FeedbackInboxViewModel } from "./data/api-feedback";
import {
  createPlaybookFromPrompt,
  loadMessageTemplateLibraryViewModel,
  loadPlaybookLibraryViewModel,
  updateMessageTemplate,
  type MessageTemplateLibraryViewModel,
  type MessageTemplateRow,
  type PlaybookLibraryViewModel
} from "./data/api-playbooks";
import { loadPriceTableViewModel, type PriceTableQuery, type PriceTableViewModel } from "./data/api-price-table";
import { loadScheduledActionViewModel, type ScheduledActionViewModel } from "./data/api-scheduled-actions";
import { createTaskExportPath, loadTaskQueueViewModel, type TaskQueueQuery, type TaskQueueViewModel } from "./data/api-tasks";
import { dashboardMetrics, leadRows, selectedLead, selectedLeadEvents } from "./data/sample-crm";
import { createLeadLoadingLabel, createRequestSequencer, leadSearchDebounceMs, loadingLeadRowsLabel } from "./data/request-state";
import { createSupportContext, pickSupportPlaceholder } from "./data/support-widget";
import { syncStateLabel, type SyncState } from "./data/sync-state";
import { getNavigationSubtitle } from "./data/workflow-priorities";

const navigation = ["Leads", "Clients", "Projects", "Cold Targets", "Activities", "Tasks", "Documents", "Content", "Price Table", "Playbooks", "Schedule", "Feedback"] as const;
type NavigationItem = (typeof navigation)[number];

const editableLeadStatuses = [
  { label: "New", value: "new" },
  { label: "Needs info", value: "needs_info" },
  { label: "Manual price", value: "kp_manual" },
  { label: "KP sent", value: "kp_sent" },
  { label: "Won", value: "won" },
  { label: "Lost", value: "lost" }
];

const fallbackViewModel: CrmViewModel = {
  dashboardMetrics,
  leadRows,
  leadTotal: leadRows.length,
  leadLimit: leadRows.length,
  leadOffset: 0,
  selectedLead: {
    ...selectedLead,
    id: "L-2026-014",
    statusTone: "sent",
    statusValue: "kp_sent"
  },
  selectedLeadEvents
};

const fallbackTaskQueue: TaskQueueViewModel = {
  rows: [],
  total: 0,
  openTotal: 0,
  urgentTotal: 0
};

const fallbackDocumentList: DocumentListViewModel = {
  rows: [],
  total: 0,
  sentTotal: 0,
  draftTotal: 0
};

const fallbackContentList: ContentListViewModel = {
  rows: [],
  total: 0,
  ideaTotal: 0,
  reviewTotal: 0
};

const fallbackPriceTable: PriceTableViewModel = {
  rows: [],
  total: 0,
  minNet: "-",
  maxGross: "-"
};

const fallbackPlaybookLibrary: PlaybookLibraryViewModel = {
  rows: [],
  total: 0,
  activeTotal: 0,
  draftTotal: 0,
  reviewRequiredTotal: 0
};

const fallbackMessageTemplateLibrary: MessageTemplateLibraryViewModel = {
  rows: [],
  total: 0,
  activeTotal: 0,
  draftTotal: 0
};

type MessageTemplateDraft = Pick<MessageTemplateRow, "subject" | "body" | "status">;

const fallbackScheduledActions: ScheduledActionViewModel = {
  rows: [],
  total: 0,
  scheduledTotal: 0,
  draftTotal: 0,
  reviewRequiredTotal: 0
};

const fallbackEntityWorkspace: EntityWorkspaceViewModel = {
  title: "Clients",
  rows: [],
  total: 0,
  kpis: [
    { label: "Records", value: "0", hint: "Current workspace" },
    { label: "Focus", value: "0", hint: "Needs attention" },
    { label: "Ready", value: "0", hint: "Next action" }
  ]
};

const fallbackFeedbackInbox: FeedbackInboxViewModel = {
  rows: [],
  total: 0,
  newTotal: 0,
  plannedTotal: 0
};

const defaultLeadForm: CreateLeadInput = {
  id: "L-2026-099",
  clientId: "C-2026-009",
  createdDate: "2026-05-20",
  temperature: "warm",
  requestType: "efh_standard",
  urgency: "medium",
  bgfM2: 145,
  isStandard: true,
  status: "new",
  outcome: "unknown",
  projectAddress: "",
  missingData: "",
  rawInput: "",
  preferredLanguage: "EN",
  detectedLanguage: "EN",
  replyLanguage: "EN"
};

const defaultImportText = JSON.stringify(
  {
    resources: {
      clients: [
        {
          id: "C-2026-130",
          createdDate: "2026-05-20",
          name: "Imported Bauherrschaft",
          clientType: "private",
          language: "DE",
          source: "import"
        }
      ],
      leads: [
        {
          id: "L-2026-130",
          clientId: "C-2026-130",
          createdDate: "2026-05-20",
          temperature: "warm",
          requestType: "efh_standard",
          urgency: "medium",
          isStandard: true,
          status: "new",
          outcome: "unknown"
        }
      ]
    }
  },
  null,
  2
);

function formatImportResult(result: ImportCrmResult): string {
  const mode = result.dryRun ? "Preview" : "Imported";
  const errorText = result.errors.length > 0 ? `, ${result.errors.length} errors` : "";
  return `${mode}: ${result.created} created, ${result.skipped} skipped${errorText}`;
}

function createMessageTemplateDraft(template: MessageTemplateRow | undefined): MessageTemplateDraft {
  return {
    subject: template?.subject ?? "",
    body: template?.body ?? "",
    status: template?.status ?? "draft"
  };
}

function entityWorkspaceNameForNavigation(item: NavigationItem): EntityWorkspaceName | undefined {
  if (item === "Clients") {
    return "clients";
  }

  if (item === "Projects") {
    return "projects";
  }

  if (item === "Cold Targets") {
    return "cold-targets";
  }

  return undefined;
}

export function App() {
  const leadRequestSequencer = useRef(createRequestSequencer());
  const [activeNavigation, setActiveNavigation] = useState<NavigationItem>("Leads");
  const [viewModel, setViewModel] = useState<CrmViewModel>(fallbackViewModel);
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [taskQueue, setTaskQueue] = useState<TaskQueueViewModel>(fallbackTaskQueue);
  const [taskQueueState, setTaskQueueState] = useState<SyncState>("loading");
  const [taskQueueOwner, setTaskQueueOwner] = useState("");
  const [taskQueueDueDate, setTaskQueueDueDate] = useState("");
  const [taskQueueSort, setTaskQueueSort] = useState<TaskQueueQuery["sort"]>("dueDate");
  const [documentList, setDocumentList] = useState<DocumentListViewModel>(fallbackDocumentList);
  const [documentListState, setDocumentListState] = useState<SyncState>("loading");
  const [documentStatusFilter, setDocumentStatusFilter] = useState("");
  const [documentTypeFilter, setDocumentTypeFilter] = useState("");
  const [documentLeadFilter, setDocumentLeadFilter] = useState("");
  const [contentList, setContentList] = useState<ContentListViewModel>(fallbackContentList);
  const [contentListState, setContentListState] = useState<SyncState>("loading");
  const [contentStatusFilter, setContentStatusFilter] = useState("");
  const [contentTypeFilter, setContentTypeFilter] = useState("");
  const [contentOwnerFilter, setContentOwnerFilter] = useState("");
  const [contentDraft, setContentDraft] = useState({
    coreIdea: "",
    contentType: "case_study",
    recommendedChannels: "linkedin_de",
    owner: "Katya",
    transcript: "",
    missingMaterials: ""
  });
  const [contentSaveState, setContentSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [contentSaveMessage, setContentSaveMessage] = useState("");
  const [priceTable, setPriceTable] = useState<PriceTableViewModel>(fallbackPriceTable);
  const [priceTableState, setPriceTableState] = useState<SyncState>("loading");
  const [priceTableYear, setPriceTableYear] = useState("2026");
  const [priceTableBgf, setPriceTableBgf] = useState("");
  const [playbookLibrary, setPlaybookLibrary] = useState<PlaybookLibraryViewModel>(fallbackPlaybookLibrary);
  const [messageTemplateLibrary, setMessageTemplateLibrary] = useState<MessageTemplateLibraryViewModel>(fallbackMessageTemplateLibrary);
  const [playbookLibraryState, setPlaybookLibraryState] = useState<SyncState>("loading");
  const [playbookPrompt, setPlaybookPrompt] = useState("");
  const [playbookPromptState, setPlaybookPromptState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [playbookPromptMessage, setPlaybookPromptMessage] = useState("");
  const [selectedMessageTemplateId, setSelectedMessageTemplateId] = useState("");
  const [messageTemplateDraft, setMessageTemplateDraft] = useState<MessageTemplateDraft>(createMessageTemplateDraft(undefined));
  const [messageTemplateSaveState, setMessageTemplateSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [messageTemplateMessage, setMessageTemplateMessage] = useState("");
  const [scheduledActions, setScheduledActions] = useState<ScheduledActionViewModel>(fallbackScheduledActions);
  const [scheduledActionState, setScheduledActionState] = useState<SyncState>("loading");
  const [entityWorkspace, setEntityWorkspace] = useState<EntityWorkspaceViewModel>(fallbackEntityWorkspace);
  const [entityWorkspaceState, setEntityWorkspaceState] = useState<SyncState>("loading");
  const [coldTargetsDueOnly, setColdTargetsDueOnly] = useState(false);
  const [targetConversionState, setTargetConversionState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [targetConversionMessage, setTargetConversionMessage] = useState("");
  const [feedbackInbox, setFeedbackInbox] = useState<FeedbackInboxViewModel>(fallbackFeedbackInbox);
  const [feedbackState, setFeedbackState] = useState<SyncState>("loading");
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSaveState, setFeedbackSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isLeadDetailOpen, setIsLeadDetailOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState("L-2026-014");
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [leadForm, setLeadForm] = useState<CreateLeadInput>(defaultLeadForm);
  const [importText, setImportText] = useState(defaultImportText);
  const [importStatus, setImportStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [importMessage, setImportMessage] = useState("");
  const [formStatus, setFormStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [formMessage, setFormMessage] = useState("");
  const [statusDraft, setStatusDraft] = useState(fallbackViewModel.selectedLead.statusValue);
  const [statusSaveState, setStatusSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [actionPlanPrompt, setActionPlanPrompt] = useState("");
  const [actionPlanState, setActionPlanState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [actionPlanMessage, setActionPlanMessage] = useState("");
  const [researchSource, setResearchSource] = useState("linkedin");
  const [researchSourceUrl, setResearchSourceUrl] = useState("");
  const [researchBrief, setResearchBrief] = useState("");
  const [researchState, setResearchState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [researchMessage, setResearchMessage] = useState("");
  const [taskPlanPrompt, setTaskPlanPrompt] = useState("");
  const [taskPlanDueDate, setTaskPlanDueDate] = useState("");
  const [taskPlanState, setTaskPlanState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [taskPlanMessage, setTaskPlanMessage] = useState("");
  const [planApprovalState, setPlanApprovalState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [planApprovalMessage, setPlanApprovalMessage] = useState("");
  const [taskActionState, setTaskActionState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [taskActionMessage, setTaskActionMessage] = useState("");
  const [activeDetailTab, setActiveDetailTab] = useState<LeadDetailTab>("Activities");
  const [activeFilter, setActiveFilter] = useState<LeadFilter>("All");
  const [leadSearch, setLeadSearch] = useState("");
  const [debouncedLeadSearch, setDebouncedLeadSearch] = useState("");
  const [activeSort, setActiveSort] = useState<LeadSort>("Newest");
  const [leadOffset, setLeadOffset] = useState(0);
  const [leadPageSize, setLeadPageSize] = useState<LeadPageSize>(25);
  const visibleLeadRows = createVisibleLeadRows(viewModel.leadRows, viewModel.selectedLead.id, {
    applyLocalControls: syncState === "error",
    filter: activeFilter,
    searchText: syncState === "error" ? leadSearch : debouncedLeadSearch,
    sort: activeSort
  });
  const leadTableSummary = createLeadTableSummary(viewModel.leadTotal, visibleLeadRows.length, viewModel.leadOffset);
  const leadPagination = createLeadPagination(viewModel.leadTotal, viewModel.leadLimit, viewModel.leadOffset);
  const hasActiveTableControls = hasActiveLeadControls(leadSearch, activeFilter, activeSort, leadPageSize, leadOffset);
  const leadLoadingLabel = createLeadLoadingLabel(syncState === "loading");
  const detailTabCounts = createLeadDetailTabCounts(viewModel.selectedLeadEvents);
  const visibleDetailEvents = filterLeadDetailEvents(viewModel.selectedLeadEvents, activeDetailTab);
  const selectedMessageTemplate = messageTemplateLibrary.rows.find((template) => template.id === selectedMessageTemplateId);
  const entityWorkspaceName = entityWorkspaceNameForNavigation(activeNavigation);
  const supportContext = createSupportContext({
    activeNavigation,
    selectedEntityId: activeNavigation === "Leads" ? selectedLeadId : undefined,
    searchText: activeNavigation === "Leads" ? leadSearch : undefined,
    filter: activeNavigation === "Leads" ? activeFilter : undefined,
    sort: activeNavigation === "Leads" ? activeSort : undefined
  });
  const supportPlaceholder = pickSupportPlaceholder(activeNavigation);
  const sectionSyncState =
    activeNavigation === "Tasks"
      ? taskQueueState
      : activeNavigation === "Documents"
        ? documentListState
        : activeNavigation === "Content"
          ? contentListState
          : activeNavigation === "Price Table"
            ? priceTableState
            : activeNavigation === "Playbooks"
              ? playbookLibraryState
              : activeNavigation === "Schedule"
                ? scheduledActionState
                : activeNavigation === "Feedback"
                  ? feedbackState
                  : entityWorkspaceName
                    ? entityWorkspaceState
                    : syncState;

  function createTaskQueueQuery(): TaskQueueQuery {
    return {
      status: "open",
      dueDate: taskQueueDueDate || undefined,
      owner: taskQueueOwner || undefined,
      sort: taskQueueSort
    };
  }

  function createDocumentListQuery(): DocumentListQuery {
    return {
      documentStatus: documentStatusFilter || undefined,
      documentType: documentTypeFilter || undefined,
      leadId: documentLeadFilter || undefined
    };
  }

  function createContentListQuery(): ContentListQuery {
    return {
      status: contentStatusFilter || undefined,
      contentType: contentTypeFilter || undefined,
      owner: contentOwnerFilter || undefined
    };
  }

  function createPriceTableQuery(): PriceTableQuery {
    return {
      year: priceTableYear ? Number(priceTableYear) : undefined,
      bgfM2: priceTableBgf ? Number(priceTableBgf) : undefined
    };
  }

  function createColdTargetDueBefore() {
    const dueBefore = new Date();
    dueBefore.setDate(dueBefore.getDate() + 8);
    return dueBefore.toISOString().slice(0, 10);
  }

  function createEntityWorkspaceQuery(kind: EntityWorkspaceName) {
    return kind === "cold-targets" && coldTargetsDueOnly ? { dueBefore: createColdTargetDueBefore() } : undefined;
  }

  function refreshTaskQueue() {
    setTaskQueueState("loading");

    return loadTaskQueueViewModel(createTaskQueueQuery())
      .then((nextTaskQueue) => {
        setTaskQueue(nextTaskQueue);
        setTaskQueueState("loaded");
      })
      .catch(() => {
        setTaskQueueState("error");
      });
  }

  function refreshEntityWorkspace(kind: EntityWorkspaceName) {
    setEntityWorkspaceState("loading");

    return loadEntityWorkspaceViewModel(kind, createEntityWorkspaceQuery(kind))
      .then((nextEntityWorkspace) => {
        setEntityWorkspace(nextEntityWorkspace);
        setEntityWorkspaceState("loaded");
      })
      .catch(() => {
        setEntityWorkspaceState("error");
      });
  }

  function refreshContentList() {
    setContentListState("loading");

    return loadContentListViewModel(createContentListQuery())
      .then((nextContentList) => {
        setContentList(nextContentList);
        setContentListState("loaded");
      })
      .catch(() => {
        setContentListState("error");
      });
  }

  function refreshFeedbackInbox() {
    setFeedbackState("loading");

    return loadFeedbackInboxViewModel()
      .then((nextFeedbackInbox) => {
        setFeedbackInbox(nextFeedbackInbox);
        setFeedbackState("loaded");
      })
      .catch(() => {
        setFeedbackState("error");
      });
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedLeadSearch(leadSearch);
    }, leadSearchDebounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [leadSearch]);

  function refreshCrmViewModel() {
    const requestId = leadRequestSequencer.current.next();
    setSyncState("loading");

    return loadCrmViewModelForLead(selectedLeadId, createLeadListQuery(debouncedLeadSearch, activeFilter, activeSort, { limit: leadPageSize, offset: leadOffset }))
      .then((nextViewModel) => {
        if (leadRequestSequencer.current.isLatest(requestId)) {
          setViewModel(nextViewModel);
          setStatusDraft(nextViewModel.selectedLead.statusValue);
          setSyncState("loaded");
        }
      })
      .catch(() => {
        if (leadRequestSequencer.current.isLatest(requestId)) {
          setSyncState("error");
        }
      });
  }

  useEffect(() => {
    let active = true;
    const requestId = leadRequestSequencer.current.next();

    setSyncState("loading");

    loadCrmViewModelForLead(selectedLeadId, createLeadListQuery(debouncedLeadSearch, activeFilter, activeSort, { limit: leadPageSize, offset: leadOffset }))
      .then((nextViewModel) => {
        if (active && leadRequestSequencer.current.isLatest(requestId)) {
          setViewModel(nextViewModel);
          setStatusDraft(nextViewModel.selectedLead.statusValue);
          setSyncState("loaded");
        }
      })
      .catch(() => {
        if (active && leadRequestSequencer.current.isLatest(requestId)) {
          setSyncState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [selectedLeadId, debouncedLeadSearch, activeFilter, activeSort, leadOffset, leadPageSize]);

  useEffect(() => {
    let active = true;
    setTaskQueueState("loading");

    loadTaskQueueViewModel(createTaskQueueQuery())
      .then((nextTaskQueue) => {
        if (active) {
          setTaskQueue(nextTaskQueue);
          setTaskQueueState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setTaskQueueState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [taskQueueDueDate, taskQueueOwner, taskQueueSort]);

  useEffect(() => {
    let active = true;
    setDocumentListState("loading");

    loadDocumentListViewModel(createDocumentListQuery())
      .then((nextDocumentList) => {
        if (active) {
          setDocumentList(nextDocumentList);
          setDocumentListState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setDocumentListState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [documentLeadFilter, documentStatusFilter, documentTypeFilter]);

  useEffect(() => {
    let active = true;
    setContentListState("loading");

    loadContentListViewModel(createContentListQuery())
      .then((nextContentList) => {
        if (active) {
          setContentList(nextContentList);
          setContentListState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setContentListState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [contentOwnerFilter, contentStatusFilter, contentTypeFilter]);

  useEffect(() => {
    let active = true;
    setPriceTableState("loading");

    loadPriceTableViewModel(createPriceTableQuery())
      .then((nextPriceTable) => {
        if (active) {
          setPriceTable(nextPriceTable);
          setPriceTableState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setPriceTableState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [priceTableBgf, priceTableYear]);

  useEffect(() => {
    let active = true;
    setPlaybookLibraryState("loading");

    Promise.all([loadPlaybookLibraryViewModel(), loadMessageTemplateLibraryViewModel()])
      .then(([nextPlaybookLibrary, nextMessageTemplateLibrary]) => {
        if (active) {
          setPlaybookLibrary(nextPlaybookLibrary);
          setMessageTemplateLibrary(nextMessageTemplateLibrary);
          const firstTemplate = nextMessageTemplateLibrary.rows[0];
          setSelectedMessageTemplateId(firstTemplate?.id ?? "");
          setMessageTemplateDraft(createMessageTemplateDraft(firstTemplate));
          setPlaybookLibraryState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setPlaybookLibraryState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setScheduledActionState("loading");

    loadScheduledActionViewModel()
      .then((nextScheduledActions) => {
        if (active) {
          setScheduledActions(nextScheduledActions);
          setScheduledActionState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setScheduledActionState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!entityWorkspaceName) {
      return;
    }

    let active = true;
    setEntityWorkspaceState("loading");

    loadEntityWorkspaceViewModel(entityWorkspaceName, createEntityWorkspaceQuery(entityWorkspaceName))
      .then((nextEntityWorkspace) => {
        if (active) {
          setEntityWorkspace(nextEntityWorkspace);
          setEntityWorkspaceState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setEntityWorkspaceState("error");
        }
      });

    return () => {
      active = false;
    };
  }, [entityWorkspaceName, coldTargetsDueOnly]);

  useEffect(() => {
    let active = true;
    setFeedbackState("loading");

    loadFeedbackInboxViewModel()
      .then((nextFeedbackInbox) => {
        if (active) {
          setFeedbackInbox(nextFeedbackInbox);
          setFeedbackState("loaded");
        }
      })
      .catch(() => {
        if (active) {
          setFeedbackState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleConvertColdTarget(targetId: string) {
    if (!entityWorkspaceName) {
      return;
    }

    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await convertColdTarget(targetId);
      await refreshEntityWorkspace(entityWorkspaceName);
      await refreshCrmViewModel();
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.target.id} converted to ${result.lead.id}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not convert cold target");
    }
  }

  async function handleLogColdTargetTouch(targetId: string, channel: string) {
    if (!entityWorkspaceName) {
      return;
    }

    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await logColdTargetTouch(targetId, channel, `${channel} cadence touch logged from Cold Targets.`);
      await refreshEntityWorkspace(entityWorkspaceName);
      await refreshTaskQueue();
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.target.id} touch logged; next task ${result.nextTaskId}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not log cold target touch");
    }
  }

  async function handleRecordColdTargetLater(targetId: string) {
    if (!entityWorkspaceName) {
      return;
    }

    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await recordColdTargetResponse(targetId, "responded_later", "Asked to reconnect later.");
      await refreshEntityWorkspace(entityWorkspaceName);
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.target.id} marked ${result.target.outcome}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not record cold target response");
    }
  }

  async function handleRecordColdTargetNotFit(targetId: string) {
    if (!entityWorkspaceName) {
      return;
    }

    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await recordColdTargetResponse(targetId, "not_fit", "Classified as not fit for the current cadence.");
      await refreshEntityWorkspace(entityWorkspaceName);
      await refreshTaskQueue();
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.target.id} marked ${result.target.outcome}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not classify cold target");
    }
  }

  async function handleRecordColdTargetInterested(targetId: string) {
    if (!entityWorkspaceName) {
      return;
    }

    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await recordColdTargetResponse(targetId, "responded_interested", "Interested response captured; review conversion.");
      await refreshEntityWorkspace(entityWorkspaceName);
      await refreshTaskQueue();
      setTargetConversionState("saved");
      setTargetConversionMessage(result.task ? `${result.target.id} interested, ${result.task.id} created` : `${result.target.id} interested`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not record interested response");
    }
  }

  async function handleSaveProjectWorkspaceLinks(projectId: string) {
    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await saveProjectWorkspaceLinks(projectId, {
        driveLink: `https://drive.example/${projectId}`,
        telegramLink: `https://t.me/${projectId.toLowerCase().replaceAll("-", "")}`,
        whatsappLink: `https://wa.me/${projectId.replace(/\D/g, "") || "491700000000"}`,
        hubstaffLink: `https://hubstaff.example/${projectId}`,
        analysisLink: `https://analysis.example/${projectId}`
      });
      await refreshEntityWorkspace("projects");
      await refreshTaskQueue();
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.item.id} workspace linked`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not save project workspace links");
    }
  }

  async function handleAssignProjectLead(projectId: string) {
    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await assignProjectTeamMember(projectId, {
        personName: "Katya Reyzbikh",
        role: "main_architect",
        email: "katya@example.com"
      });
      await refreshEntityWorkspace("projects");
      setTargetConversionState("saved");
      setTargetConversionMessage(`${result.item.role} assigned to ${result.project.id}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not assign project role");
    }
  }

  async function handleCheckProjectWorkspace(projectId: string) {
    setTargetConversionState("saving");
    setTargetConversionMessage("");

    try {
      const result = await loadProjectWorkspaceReadiness(projectId);
      setTargetConversionState(result.ready ? "saved" : "idle");
      setTargetConversionMessage(`${projectId}: ${result.checklist}`);
    } catch (error) {
      setTargetConversionState("error");
      setTargetConversionMessage(error instanceof Error ? error.message : "Could not load project workspace checklist");
    }
  }

  function updateLeadForm(field: keyof CreateLeadInput, value: string | boolean | number | undefined) {
    setLeadForm((current) => ({ ...current, [field]: value }));
  }

  function handleStatusDraftChange(value: string) {
    setStatusDraft(value);
    setStatusSaveState("idle");
    setStatusMessage("");
  }

  function handleDetailTabChange(tab: LeadDetailTab) {
    setActiveDetailTab(tab);
    setTaskActionState("idle");
    setTaskActionMessage("");
    setPlanApprovalState("idle");
    setPlanApprovalMessage("");
    setResearchState("idle");
    setResearchMessage("");
  }

  function handleSearchChange(value: string) {
    setLeadSearch(value);
    setLeadOffset(0);
  }

  function handleFilterChange(filter: LeadFilter) {
    setActiveFilter(filter);
    setLeadOffset(0);
  }

  function handleSortChange(sort: LeadSort) {
    setActiveSort(sort);
    setLeadOffset(0);
  }

  function handlePageSizeChange(pageSize: LeadPageSize) {
    setLeadPageSize(pageSize);
    setLeadOffset(0);
  }

  function handleSelectMessageTemplate(templateId: string) {
    const nextTemplate = messageTemplateLibrary.rows.find((template) => template.id === templateId);
    setSelectedMessageTemplateId(templateId);
    setMessageTemplateDraft(createMessageTemplateDraft(nextTemplate));
    setMessageTemplateSaveState("idle");
    setMessageTemplateMessage("");
  }

  function updateMessageTemplateDraft(field: keyof MessageTemplateDraft, value: string) {
    setMessageTemplateDraft((current) => ({ ...current, [field]: value }));
    setMessageTemplateSaveState("idle");
    setMessageTemplateMessage("");
  }

  function updatePlaybookPrompt(value: string) {
    setPlaybookPrompt(value);
    setPlaybookPromptState("idle");
    setPlaybookPromptMessage("");
  }

  function updateContentDraft(field: keyof typeof contentDraft, value: string) {
    setContentDraft((current) => ({ ...current, [field]: value }));
    setContentSaveState("idle");
    setContentSaveMessage("");
  }

  function resetLeadTableView() {
    setLeadSearch("");
    setActiveFilter("All");
    setActiveSort("Newest");
    setLeadPageSize(25);
    setLeadOffset(0);
  }

  function handleExportLeads() {
    const exportUrl = createLeadExportPath(
      createLeadListQuery(debouncedLeadSearch, activeFilter, activeSort, { limit: leadPageSize, offset: leadOffset })
    );
    window.location.assign(exportUrl);
  }

  function handleExportTasks() {
    window.location.assign(createTaskExportPath(createTaskQueueQuery()));
  }

  function handleExportDocuments() {
    window.location.assign(createDocumentExportPath(createDocumentListQuery()));
  }

  function handleExportContent() {
    window.location.assign(createContentExportPath(createContentListQuery()));
  }

  async function handleCreateContentCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setContentSaveState("saving");
    setContentSaveMessage("");

    try {
      const result = await createContentCase(contentDraft);
      await refreshContentList();
      setContentDraft((current) => ({ ...current, coreIdea: "", transcript: "", missingMaterials: "" }));
      setContentSaveState("saved");
      setContentSaveMessage(`${result.item.id} created`);
    } catch (error) {
      setContentSaveState("error");
      setContentSaveMessage(error instanceof Error ? error.message : "Could not create content case");
    }
  }

  async function handlePublishContentCase(contentCaseId: string) {
    setContentSaveState("saving");
    setContentSaveMessage("");

    try {
      await publishContentCase(contentCaseId, "linkedin_de");
      await refreshContentList();
      setContentSaveState("saved");
      setContentSaveMessage(`${contentCaseId} published`);
    } catch (error) {
      setContentSaveState("error");
      setContentSaveMessage(error instanceof Error ? error.message : "Could not publish content case");
    }
  }

  async function handleSubmitContentCaseForReview(contentCaseId: string) {
    setContentSaveState("saving");
    setContentSaveMessage("");

    try {
      const result = await submitContentCaseForReview(contentCaseId);
      await refreshContentList();
      await refreshTaskQueue();
      setContentSaveState("saved");
      setContentSaveMessage(`${result.item.id} submitted for review`);
    } catch (error) {
      setContentSaveState("error");
      setContentSaveMessage(error instanceof Error ? error.message : "Could not submit content case");
    }
  }

  async function handleDraftContentCase(contentCaseId: string) {
    setContentSaveState("saving");
    setContentSaveMessage("");

    try {
      const result = await draftContentCase(contentCaseId, {
        transcript: "Drafted from captured project/client observation.",
        missingMaterials: "Confirm visual material before publication."
      });
      await refreshContentList();
      setContentSaveState("saved");
      setContentSaveMessage(`${result.item.id} drafted`);
    } catch (error) {
      setContentSaveState("error");
      setContentSaveMessage(error instanceof Error ? error.message : "Could not draft content case");
    }
  }

  async function handleScheduleContentCase(contentCaseId: string) {
    setContentSaveState("saving");
    setContentSaveMessage("");

    try {
      const scheduledFor = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const result = await scheduleContentCase(contentCaseId, scheduledFor, "linkedin_de");
      await refreshContentList();
      await refreshTaskQueue();
      setContentSaveState("saved");
      setContentSaveMessage(`${result.item.id} scheduled for ${scheduledFor}`);
    } catch (error) {
      setContentSaveState("error");
      setContentSaveMessage(error instanceof Error ? error.message : "Could not schedule content case");
    }
  }

  async function handleCreateLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormStatus("saving");
    setFormMessage("");

    try {
      await createLead({
        ...leadForm,
        bgfM2: leadForm.bgfM2 || undefined,
        projectAddress: leadForm.projectAddress || undefined,
        missingData: leadForm.missingData || undefined,
        rawInput: leadForm.rawInput || undefined,
        preferredLanguage: leadForm.preferredLanguage || undefined,
        detectedLanguage: leadForm.detectedLanguage || undefined,
        replyLanguage: leadForm.replyLanguage || undefined
      });
      setSelectedLeadId(leadForm.id);
      setFormStatus("saved");
      setFormMessage(`${leadForm.id} created`);
      setIsNewLeadOpen(false);
      setLeadForm({ ...defaultLeadForm, id: `L-2026-${Math.floor(Math.random() * 800 + 100)}` });
    } catch (error) {
      setFormStatus("error");
      setFormMessage(error instanceof Error ? error.message : "Could not create lead");
    }
  }

  async function handleSaveLeadStatus() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      await updateLead(viewModel.selectedLead.id, { status: statusDraft });
      await refreshCrmViewModel();
      setStatusSaveState("saved");
      setStatusMessage("Status saved");
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not update status");
    }
  }

  async function handleGenerateKpDraft() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      const result = await generateKpDraft(viewModel.selectedLead.id);
      await refreshCrmViewModel();
      setActiveDetailTab("Documents");
      setStatusSaveState("saved");
      setStatusMessage(`${result.item.id} drafted`);
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not generate KP draft");
    }
  }

  async function handlePreviewLeadPrice() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      const result = await previewLeadPrice(viewModel.selectedLead.id);
      setStatusSaveState(result.canGenerateKp ? "saved" : "error");
      setStatusMessage(
        result.canGenerateKp
          ? `Price match: ${result.amountNetEur} EUR net / ${result.amountGrossEur} EUR gross`
          : result.reason ?? "No price table match"
      );
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not preview lead price");
    }
  }

  async function handleRegisterKpDocument() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      const result = await registerKpDocument(viewModel.selectedLead.id, {
        title: `Registered KP ${viewModel.selectedLead.title}`,
        fileLink: `docs://offers/manual-${viewModel.selectedLead.id}`,
        language: "DE"
      });
      await refreshCrmViewModel();
      setActiveDetailTab("Documents");
      setStatusSaveState("saved");
      setStatusMessage(`${result.item.id} registered`);
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not register KP document");
    }
  }

  async function handleRequestLeadMissingInfo() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      const summary = viewModel.selectedLead.intelligence.missingInformation;
      const result = await requestLeadMissingInfo(viewModel.selectedLead.id, summary);
      await refreshCrmViewModel();
      await refreshTaskQueue();
      setActiveDetailTab("Tasks");
      setStatusSaveState("saved");
      setStatusMessage(`${result.task.id} created`);
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not request missing information");
    }
  }

  async function handleSendKp() {
    setStatusSaveState("saving");
    setStatusMessage("");

    try {
      const result = await sendKp(viewModel.selectedLead.id, "whatsapp");
      await refreshCrmViewModel();
      setActiveDetailTab("Tasks");
      setStatusSaveState("saved");
      setStatusMessage(`${result.lead.id} marked KP sent`);
    } catch (error) {
      setStatusSaveState("error");
      setStatusMessage(error instanceof Error ? error.message : "Could not mark KP sent");
    }
  }

  async function handleCreateActionPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = actionPlanPrompt.trim();

    if (!prompt) {
      setActionPlanState("error");
      setActionPlanMessage("Describe the approach first");
      return;
    }

    setActionPlanState("saving");
    setActionPlanMessage("");

    try {
      const plan = await createActionPlanFromPrompt(viewModel.selectedLead.id, prompt);
      setActionPlanPrompt("");
      await refreshCrmViewModel();
      setActiveDetailTab("Plans");
      setActionPlanState("saved");
      setActionPlanMessage(`${plan.id} saved as draft`);
    } catch (error) {
      setActionPlanState("error");
      setActionPlanMessage(error instanceof Error ? error.message : "Could not create action plan");
    }
  }

  async function handleCreateResearchNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brief = researchBrief.trim();

    if (!brief) {
      setResearchState("error");
      setResearchMessage("Add a research brief first");
      return;
    }

    setResearchState("saving");
    setResearchMessage("");

    try {
      const note = await createResearchNoteFromBrief(viewModel.selectedLead.id, {
        source: researchSource.trim() || "manual",
        sourceUrl: researchSourceUrl.trim() || undefined,
        brief
      });
      setResearchBrief("");
      setResearchSourceUrl("");
      await refreshCrmViewModel();
      setActiveDetailTab("Research");
      setResearchState("saved");
      setResearchMessage(`${note.id} saved as research draft`);
    } catch (error) {
      setResearchState("error");
      setResearchMessage(error instanceof Error ? error.message : "Could not create research note");
    }
  }

  async function handleCreateTaskPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = taskPlanPrompt.trim();

    if (!prompt) {
      setTaskPlanState("error");
      setTaskPlanMessage("Describe the task plan first");
      return;
    }

    setTaskPlanState("saving");
    setTaskPlanMessage("");

    try {
      const result = await createTaskPlanFromPrompt(viewModel.selectedLead.id, {
        prompt,
        dueDate: taskPlanDueDate || undefined
      });
      setTaskPlanPrompt("");
      setTaskPlanDueDate("");
      await refreshCrmViewModel();
      await refreshTaskQueue();
      setActiveDetailTab("Tasks");
      setTaskPlanState("saved");
      setTaskPlanMessage(`${result.task.id} created for review`);
    } catch (error) {
      setTaskPlanState("error");
      setTaskPlanMessage(error instanceof Error ? error.message : "Could not create task plan");
    }
  }

  async function handleCreatePlaybookFromPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = playbookPrompt.trim();

    if (!prompt) {
      setPlaybookPromptState("error");
      setPlaybookPromptMessage("Describe the workflow first");
      return;
    }

    setPlaybookPromptState("saving");
    setPlaybookPromptMessage("");

    try {
      const playbook = await createPlaybookFromPrompt(prompt);
      const nextLibrary = await loadPlaybookLibraryViewModel();
      setPlaybookLibrary(nextLibrary);
      setPlaybookPrompt("");
      setPlaybookPromptState("saved");
      setPlaybookPromptMessage(`${playbook.id} saved as draft`);
    } catch (error) {
      setPlaybookPromptState("error");
      setPlaybookPromptMessage(error instanceof Error ? error.message : "Could not create playbook");
    }
  }

  async function handleSaveMessageTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedMessageTemplate) {
      return;
    }

    setMessageTemplateSaveState("saving");
    setMessageTemplateMessage("");

    try {
      await updateMessageTemplate(selectedMessageTemplate.id, messageTemplateDraft);
      const nextLibrary = await loadMessageTemplateLibraryViewModel();
      setMessageTemplateLibrary(nextLibrary);
      const nextTemplate = nextLibrary.rows.find((template) => template.id === selectedMessageTemplate.id);
      setMessageTemplateDraft(createMessageTemplateDraft(nextTemplate));
      setMessageTemplateSaveState("saved");
      setMessageTemplateMessage("Template saved");
    } catch (error) {
      setMessageTemplateSaveState("error");
      setMessageTemplateMessage(error instanceof Error ? error.message : "Could not save template");
    }
  }

  async function handleApproveActionPlan(planId: string) {
    setPlanApprovalState("saving");
    setPlanApprovalMessage("");

    try {
      const result = await approveActionPlan(planId);
      await refreshCrmViewModel();
      await refreshTaskQueue();
      setActiveDetailTab("Plans");
      setPlanApprovalState("saved");
      setPlanApprovalMessage(`${result.task.id} created for review`);
    } catch (error) {
      setPlanApprovalState("error");
      setPlanApprovalMessage(error instanceof Error ? error.message : "Could not approve plan");
    }
  }

  async function handleImportCrm(dryRun: boolean) {
    setImportStatus("saving");
    setImportMessage("");

    try {
      const parsed = JSON.parse(importText) as { resources: Record<string, unknown[]> };
      const result = await importCrmJson(parsed, dryRun);

      setImportStatus(result.errors.length > 0 ? "error" : "saved");
      setImportMessage(formatImportResult(result));

      if (!dryRun && result.errors.length === 0) {
        await refreshCrmViewModel();
      }
    } catch (error) {
      setImportStatus("error");
      setImportMessage(error instanceof Error ? error.message : "Could not import CRM JSON");
    }
  }

  async function handleCompleteTask(taskId: string) {
    setTaskActionState("saving");
    setTaskActionMessage("");

    try {
      await completeTask(taskId, {
        outcome: "thinking",
        summary: "Follow-up completed from lead detail."
      });
      await refreshCrmViewModel();
      await refreshTaskQueue();
      setTaskActionState("saved");
      setTaskActionMessage("Task completed");
    } catch (error) {
      setTaskActionState("error");
      setTaskActionMessage(error instanceof Error ? error.message : "Could not complete task");
    }
  }

  function openLeadDetail(leadId: string) {
    setSelectedLeadId(leadId);
    setIsLeadDetailOpen(true);
  }

  async function handleCreateFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackSaveState("saving");
    setFeedbackMessage("");

    try {
      await createFeedback({
        appSection: activeNavigation,
        rawText: feedbackText,
        summary: feedbackText.length > 96 ? `${feedbackText.slice(0, 93)}...` : feedbackText,
        lastUserActions: supportContext,
        userName: "Internal user",
        entityType: activeNavigation === "Leads" ? "lead" : undefined,
        entityId: activeNavigation === "Leads" ? selectedLeadId : undefined,
        requestType: "question",
        priority: "medium"
      });
      setFeedbackText("");
      await refreshFeedbackInbox();
      setFeedbackSaveState("saved");
      setFeedbackMessage("Support request captured");
      setIsSupportOpen(false);
    } catch (error) {
      setFeedbackSaveState("error");
      setFeedbackMessage(error instanceof Error ? error.message : "Could not save feedback");
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">R</div>
          <div>
            <strong>Reyzbikh CRM</strong>
            <span>Architecture office OS</span>
          </div>
        </div>
        <nav className="nav">
          {navigation.map((item) => (
            <button className={item === activeNavigation ? "nav-item active" : "nav-item"} key={item} onClick={() => setActiveNavigation(item)} type="button">
              <span className="dot" />
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="page-title">
            <h1>{activeNavigation}</h1>
            <p className="workflow-subtitle">{getNavigationSubtitle(activeNavigation)}</p>
          </div>
          <select
            aria-label="Section"
            className="mobile-nav-select"
            onChange={(event) => setActiveNavigation(event.target.value as NavigationItem)}
            value={activeNavigation}
          >
            {navigation.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <div className="header-actions">
            {activeNavigation === "Tasks" ||
            activeNavigation === "Documents" ||
            activeNavigation === "Content" ||
            activeNavigation === "Price Table" ||
            activeNavigation === "Playbooks" ||
            activeNavigation === "Schedule" ||
            activeNavigation === "Feedback" ||
            entityWorkspaceName ? (
              <span className={`sync-state ${sectionSyncState}`}>{syncStateLabel(sectionSyncState)}</span>
            ) : (
              <>
                <span className={`sync-state ${syncState}`}>{syncStateLabel(syncState)}</span>
                <button type="button" onClick={handleExportLeads}>
                  Export Excel
                </button>
                <button type="button" onClick={() => setIsImportOpen((open) => !open)}>
                  Import
                </button>
                <button className="primary" onClick={() => setIsNewLeadOpen((open) => !open)}>
                  New Lead
                </button>
              </>
            )}
          </div>
        </header>

        <section className="workspace">
          {activeNavigation === "Leads" && isNewLeadOpen ? (
            <form className="panel new-lead-form" onSubmit={handleCreateLead}>
              <div className="panel-head">
                <h2>New lead</h2>
                <button type="button" onClick={() => setIsNewLeadOpen(false)}>
                  Close
                </button>
              </div>
              <div className="form-grid">
                <label>
                  Lead ID
                  <input value={leadForm.id} onChange={(event) => updateLeadForm("id", event.target.value)} required />
                </label>
                <label>
                  Client ID
                  <input value={leadForm.clientId} onChange={(event) => updateLeadForm("clientId", event.target.value)} required />
                </label>
                <label>
                  Created date
                  <input type="date" value={leadForm.createdDate} onChange={(event) => updateLeadForm("createdDate", event.target.value)} required />
                </label>
                <label>
                  Request type
                  <select value={leadForm.requestType} onChange={(event) => updateLeadForm("requestType", event.target.value)}>
                    <option value="efh_standard">EFH standard</option>
                    <option value="efh_bauvoranfrage">EFH Bauvoranfrage</option>
                    <option value="bautraeger_mfh">Bautraeger MFH</option>
                    <option value="consultation">Consultation</option>
                  </select>
                </label>
                <label>
                  Temperature
                  <select value={leadForm.temperature} onChange={(event) => updateLeadForm("temperature", event.target.value)}>
                    <option value="hot">Hot</option>
                    <option value="warm">Warm</option>
                    <option value="cold">Cold</option>
                    <option value="unknown">Unknown</option>
                  </select>
                </label>
                <label>
                  Urgency
                  <select value={leadForm.urgency} onChange={(event) => updateLeadForm("urgency", event.target.value)}>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
                <label>
                  BGF
                  <input
                    min="0"
                    type="number"
                    value={leadForm.bgfM2 ?? ""}
                    onChange={(event) => updateLeadForm("bgfM2", event.target.value ? Number(event.target.value) : undefined)}
                  />
                </label>
                <label>
                  Project address
                  <input value={leadForm.projectAddress ?? ""} onChange={(event) => updateLeadForm("projectAddress", event.target.value)} />
                </label>
                <label>
                  Preferred language
                  <select value={leadForm.preferredLanguage ?? "EN"} onChange={(event) => updateLeadForm("preferredLanguage", event.target.value)}>
                    <option value="EN">English</option>
                    <option value="DE">German</option>
                    <option value="RU">Russian</option>
                  </select>
                </label>
                <label>
                  Detected language
                  <select value={leadForm.detectedLanguage ?? "EN"} onChange={(event) => updateLeadForm("detectedLanguage", event.target.value)}>
                    <option value="EN">English</option>
                    <option value="DE">German</option>
                    <option value="RU">Russian</option>
                  </select>
                </label>
                <label>
                  Reply language
                  <select value={leadForm.replyLanguage ?? "EN"} onChange={(event) => updateLeadForm("replyLanguage", event.target.value)}>
                    <option value="EN">English</option>
                    <option value="DE">German</option>
                    <option value="RU">Russian</option>
                  </select>
                </label>
                <label className="form-wide">
                  Raw input
                  <textarea
                    value={leadForm.rawInput ?? ""}
                    onChange={(event) => updateLeadForm("rawInput", event.target.value)}
                    placeholder="Paste the original Telegram, WhatsApp, email, or call note."
                    rows={3}
                  />
                </label>
                <label className="form-wide">
                  Missing data
                  <input value={leadForm.missingData ?? ""} onChange={(event) => updateLeadForm("missingData", event.target.value)} />
                </label>
                <label className="checkbox-line">
                  <input
                    checked={leadForm.isStandard}
                    type="checkbox"
                    onChange={(event) => updateLeadForm("isStandard", event.target.checked)}
                  />
                  Standard pricing
                </label>
              </div>
              <div className="form-actions">
                {formMessage ? <span className={`form-message ${formStatus}`}>{formMessage}</span> : null}
                <button className="primary" disabled={formStatus === "saving"} type="submit">
                  {formStatus === "saving" ? "Saving..." : "Create Lead"}
                </button>
              </div>
            </form>
          ) : null}

          {activeNavigation === "Leads" && isImportOpen ? (
            <section className="panel import-panel">
              <div className="panel-head">
                <h2>Import JSON</h2>
                <button type="button" onClick={() => setIsImportOpen(false)}>
                  Close
                </button>
              </div>
              <div className="import-body">
                <textarea
                  aria-label="CRM import JSON"
                  onChange={(event) => {
                    setImportText(event.target.value);
                    setImportStatus("idle");
                    setImportMessage("");
                  }}
                  spellCheck={false}
                  value={importText}
                />
                <div className="import-summary">
                  {importMessage ? <span className={`form-message ${importStatus}`}>{importMessage}</span> : <span className="muted">Paste CRM JSON resources.</span>}
                  <div className="import-actions">
                    <button disabled={importStatus === "saving"} onClick={() => handleImportCrm(true)} type="button">
                      Preview
                    </button>
                    <button className="primary" disabled={importStatus === "saving"} onClick={() => handleImportCrm(false)} type="button">
                      {importStatus === "saving" ? "Importing..." : "Import"}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {activeNavigation === "Feedback" ? (
            <>
              <div className="kpis feedback-kpis">
                <div className="kpi">
                  <div className="label">Feedback</div>
                  <div className="value">{feedbackInbox.total}</div>
                  <div className="hint">Captured product signals</div>
                </div>
                <div className="kpi">
                  <div className="label">New</div>
                  <div className="value">{feedbackInbox.newTotal}</div>
                  <div className="hint">Needs triage</div>
                </div>
                <div className="kpi">
                  <div className="label">Planned</div>
                  <div className="value">{feedbackInbox.plannedTotal}</div>
                  <div className="hint">Ready for implementation</div>
                </div>
              </div>

              <div className="feedback-grid">
                <form className="panel feedback-form" onSubmit={handleCreateFeedback}>
                  <div className="panel-head">
                    <div>
                      <h2>Support intake</h2>
                      <span className="table-summary">Context: {activeNavigation}</span>
                    </div>
                  </div>
                  <div className="feedback-form-body">
                    <textarea
                      aria-label="Feedback text"
                      onChange={(event) => {
                        setFeedbackText(event.target.value);
                        setFeedbackSaveState("idle");
                        setFeedbackMessage("");
                      }}
                      placeholder={supportPlaceholder}
                      value={feedbackText}
                    />
                    <div className="form-actions">
                      {feedbackMessage ? <span className={`form-message ${feedbackSaveState}`}>{feedbackMessage}</span> : null}
                      <button className="primary" disabled={feedbackSaveState === "saving" || !feedbackText.trim()} type="submit">
                        {feedbackSaveState === "saving" ? "Saving..." : "Send to Support"}
                      </button>
                    </div>
                  </div>
                </form>

                <section className="panel feedback-inbox-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Feedback Inbox</h2>
                      <span className="table-summary">{feedbackInbox.total} items</span>
                    </div>
                    <span className={`sync-state ${feedbackState}`}>{syncStateLabel(feedbackState)}</span>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th>Signal</th>
                        <th className="col-status">Status</th>
                        <th className="col-owner">Priority</th>
                        <th>Context</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feedbackInbox.rows.map((item) => (
                        <tr key={item.id}>
                          <td>
                            {item.title}
                            <br />
                            <span className="muted">{item.detail} - {item.source} - {item.requestType}</span>
                          </td>
                          <td>
                            <span className="status project">{item.status}</span>
                          </td>
                          <td>{item.priority}</td>
                          <td>
                            {item.context}
                            <br />
                            <span className="muted">{item.createdDate}</span>
                          </td>
                        </tr>
                      ))}
                      {feedbackInbox.rows.length === 0 ? (
                        <tr>
                          <td className="empty-row" colSpan={4}>
                            {feedbackState === "loading" ? "Loading feedback..." : "No feedback captured yet."}
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </section>
              </div>
            </>
          ) : entityWorkspaceName ? (
            <>
              <div className="kpis workflow-kpis entity-workspace-kpis">
                {entityWorkspace.kpis.map((metric) => (
                  <div className="kpi" key={metric.label}>
                    <div className="label">{metric.label}</div>
                    <div className="value">{metric.value}</div>
                    <div className="hint">{metric.hint}</div>
                  </div>
                ))}
              </div>

              <section className="panel entity-workspace-panel">
                <div className="panel-head">
                  <div>
                    <h2>{entityWorkspace.title}</h2>
                    <span className="table-summary">{entityWorkspace.total} records</span>
                  </div>
                  <div className="table-tools">
                    {entityWorkspaceName === "cold-targets" ? (
                      <button
                        className={coldTargetsDueOnly ? "primary" : "ghost"}
                        onClick={() => setColdTargetsDueOnly((current) => !current)}
                        type="button"
                      >
                        {coldTargetsDueOnly ? "Due cadence" : "All cadence"}
                      </button>
                    ) : null}
                    <span className={`sync-state ${entityWorkspaceState}`}>{syncStateLabel(entityWorkspaceState)}</span>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Record</th>
                      <th className="col-status">Status</th>
                      <th>Context</th>
                      <th>Note</th>
                      {entityWorkspaceName === "cold-targets" || entityWorkspaceName === "projects" ? <th className="col-actions">Action</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {entityWorkspace.rows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          {row.title}
                          <br />
                          <span className="muted">{row.detail}</span>
                        </td>
                        <td>
                          <span className="status project">{row.status}</span>
                        </td>
                        <td>{row.meta}</td>
                        <td>{row.note}</td>
                        {entityWorkspaceName === "projects" ? (
                          <td className="row-actions">
                            <button disabled={targetConversionState === "saving"} onClick={() => handleSaveProjectWorkspaceLinks(row.id)} type="button">
                              {targetConversionState === "saving" ? "Saving..." : "Save Links"}
                            </button>
                            <button disabled={targetConversionState === "saving"} onClick={() => handleAssignProjectLead(row.id)} type="button">
                              {targetConversionState === "saving" ? "Assigning..." : "Assign Lead"}
                            </button>
                            <button disabled={targetConversionState === "saving"} onClick={() => handleCheckProjectWorkspace(row.id)} type="button">
                              {targetConversionState === "saving" ? "Checking..." : "Checklist"}
                            </button>
                          </td>
                        ) : entityWorkspaceName === "cold-targets" ? (
                          <td className="row-actions">
                            {coldTouchActions.map((action) => (
                              <button
                                disabled={targetConversionState === "saving" || row.status === "responded_interested"}
                                key={action.channel}
                                onClick={() => handleLogColdTargetTouch(row.id, action.channel)}
                                type="button"
                              >
                                {targetConversionState === "saving" ? "Logging..." : action.label}
                              </button>
                            ))}
                            <button
                              disabled={targetConversionState === "saving" || row.status === "responded_interested"}
                              onClick={() => handleConvertColdTarget(row.id)}
                              type="button"
                            >
                              {targetConversionState === "saving" ? "Converting..." : "Convert"}
                            </button>
                            <button
                              disabled={targetConversionState === "saving" || row.status === "responded_interested"}
                              onClick={() => handleRecordColdTargetInterested(row.id)}
                              type="button"
                            >
                              {targetConversionState === "saving" ? "Saving..." : "Interested"}
                            </button>
                            <button disabled={targetConversionState === "saving"} onClick={() => handleRecordColdTargetLater(row.id)} type="button">
                              {targetConversionState === "saving" ? "Saving..." : "Respond Later"}
                            </button>
                            <button disabled={targetConversionState === "saving"} onClick={() => handleRecordColdTargetNotFit(row.id)} type="button">
                              {targetConversionState === "saving" ? "Saving..." : "Not Fit"}
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                    {entityWorkspace.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={entityWorkspaceName === "cold-targets" || entityWorkspaceName === "projects" ? 5 : 4}>
                          {entityWorkspaceState === "loading" ? `Loading ${entityWorkspace.title.toLowerCase()}...` : "No records yet."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
                {targetConversionMessage && (entityWorkspaceName === "cold-targets" || entityWorkspaceName === "projects") ? (
                  <div className={`form-message ${targetConversionState}`}>{targetConversionMessage}</div>
                ) : null}
              </section>
            </>
          ) : activeNavigation === "Tasks" ? (
            <>
              <div className="kpis task-kpis">
                <div className="kpi">
                  <div className="label">Open tasks</div>
                  <div className="value">{taskQueue.total}</div>
                  <div className="hint">Filtered from CRM API</div>
                </div>
                <div className="kpi">
                  <div className="label">Visible rows</div>
                  <div className="value">{taskQueue.rows.length}</div>
                  <div className="hint">Ready for daily triage</div>
                </div>
                <div className="kpi">
                  <div className="label">Urgent</div>
                  <div className="value">{taskQueue.urgentTotal}</div>
                  <div className="hint">Priority queue</div>
                </div>
              </div>

              <section className="panel task-queue-panel">
                <div className="panel-head">
                  <div>
                    <h2>Open tasks</h2>
                    <span className="table-summary">{taskQueue.total} open tasks</span>
                  </div>
                  <div className="table-tools">
                    <input
                      aria-label="Task due date"
                      className="lead-search task-date-filter"
                      onChange={(event) => setTaskQueueDueDate(event.target.value)}
                      type="date"
                      value={taskQueueDueDate}
                    />
                    <input
                      aria-label="Task owner"
                      className="lead-search task-owner-filter"
                      onChange={(event) => setTaskQueueOwner(event.target.value)}
                      placeholder="Owner"
                      value={taskQueueOwner}
                    />
                    <select
                      aria-label="Sort tasks"
                      className="lead-sort"
                      onChange={(event) => setTaskQueueSort(event.target.value as TaskQueueQuery["sort"])}
                      value={taskQueueSort}
                    >
                      <option value="dueDate">Due date</option>
                      <option value="priority">Priority</option>
                    </select>
                    <button
                      className="ghost"
                      disabled={!taskQueueDueDate && !taskQueueOwner && taskQueueSort === "dueDate"}
                      onClick={() => {
                        setTaskQueueDueDate("");
                        setTaskQueueOwner("");
                        setTaskQueueSort("dueDate");
                      }}
                      type="button"
                    >
                      Reset
                    </button>
                    <button onClick={handleExportTasks} type="button">
                      Export Tasks
                    </button>
                    <span className={`sync-state ${taskQueueState}`}>{syncStateLabel(taskQueueState)}</span>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th className="col-task-due">Due</th>
                      <th className="col-task-priority">Priority</th>
                      <th className="col-owner">Owner</th>
                      <th className="col-status">Status</th>
                      <th className="col-task-action">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taskQueue.rows.map((task) => (
                      <tr key={task.id}>
                        <td>
                          {task.title}
                          <br />
                          <span className="muted">{task.detail}</span>
                        </td>
                        <td>{task.dueDate}</td>
                        <td>{task.priority}</td>
                        <td>{task.owner}</td>
                        <td>
                          <span className="status active">{task.status}</span>
                        </td>
                        <td>
                          <button disabled={taskActionState === "saving"} onClick={() => handleCompleteTask(task.id)} type="button">
                            Complete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {taskQueue.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={6}>
                          {taskQueueState === "loading" ? "Loading tasks..." : "No open tasks in this queue."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
                {taskActionMessage ? <span className={`form-message task-queue-message ${taskActionState}`}>{taskActionMessage}</span> : null}
              </section>
            </>
          ) : activeNavigation === "Documents" ? (
            <>
              <div className="kpis document-kpis">
                <div className="kpi">
                  <div className="label">Documents</div>
                  <div className="value">{documentList.total}</div>
                  <div className="hint">Current filtered set</div>
                </div>
                <div className="kpi">
                  <div className="label">Sent</div>
                  <div className="value">{documentList.sentTotal}</div>
                  <div className="hint">Client-facing documents</div>
                </div>
                <div className="kpi">
                  <div className="label">Draft</div>
                  <div className="value">{documentList.draftTotal}</div>
                  <div className="hint">Needs review</div>
                </div>
              </div>

              <section className="panel document-list-panel">
                <div className="panel-head">
                  <div>
                    <h2>Documents</h2>
                    <span className="table-summary">{documentList.total} documents</span>
                  </div>
                  <div className="table-tools">
                    <select
                      aria-label="Document status"
                      className="lead-sort"
                      onChange={(event) => setDocumentStatusFilter(event.target.value)}
                      value={documentStatusFilter}
                    >
                      <option value="">All status</option>
                      <option value="draft">Draft</option>
                      <option value="review">Review</option>
                      <option value="sent">Sent</option>
                      <option value="signed">Signed</option>
                    </select>
                    <select
                      aria-label="Document type"
                      className="lead-sort document-type-filter"
                      onChange={(event) => setDocumentTypeFilter(event.target.value)}
                      value={documentTypeFilter}
                    >
                      <option value="">All types</option>
                      <option value="honorarangebot">Honorarangebot</option>
                      <option value="vertrag">Vertrag</option>
                      <option value="rechnung">Rechnung</option>
                    </select>
                    <input
                      aria-label="Document lead"
                      className="lead-search document-lead-filter"
                      onChange={(event) => setDocumentLeadFilter(event.target.value)}
                      placeholder="Lead ID"
                      value={documentLeadFilter}
                    />
                    <button
                      className="ghost"
                      disabled={!documentStatusFilter && !documentTypeFilter && !documentLeadFilter}
                      onClick={() => {
                        setDocumentStatusFilter("");
                        setDocumentTypeFilter("");
                        setDocumentLeadFilter("");
                      }}
                      type="button"
                    >
                      Reset
                    </button>
                    <button onClick={handleExportDocuments} type="button">
                      Export Documents
                    </button>
                    <span className={`sync-state ${documentListState}`}>{syncStateLabel(documentListState)}</span>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th className="col-document-date">Date</th>
                      <th className="col-status">Status</th>
                      <th className="col-owner">Owner</th>
                      <th className="col-document-amount">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentList.rows.map((document) => (
                      <tr key={document.id}>
                        <td>
                          {document.title}
                          <br />
                          <span className="muted">{document.detail}</span>
                        </td>
                        <td>{document.documentDate}</td>
                        <td>
                          <span className="status project">{document.status}</span>
                        </td>
                        <td>{document.owner}</td>
                        <td>{document.amount}</td>
                      </tr>
                    ))}
                    {documentList.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={5}>
                          {documentListState === "loading" ? "Loading documents..." : "No documents match this view."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </section>
            </>
          ) : activeNavigation === "Content" ? (
            <>
              <div className="kpis workflow-kpis content-kpis">
                <div className="kpi">
                  <div className="label">Content cases</div>
                  <div className="value">{contentList.total}</div>
                  <div className="hint">Current filtered set</div>
                </div>
                <div className="kpi">
                  <div className="label">Ideas</div>
                  <div className="value">{contentList.ideaTotal}</div>
                  <div className="hint">Raw observations</div>
                </div>
                <div className="kpi">
                  <div className="label">Review</div>
                  <div className="value">{contentList.reviewTotal}</div>
                  <div className="hint">Needs editorial pass</div>
                </div>
              </div>

              <section className="panel content-create-panel">
                <div className="panel-head">
                  <div>
                    <h2>Create content case</h2>
                    <span className="table-summary">L04 factory intake: idea, channel, owner, review status</span>
                  </div>
                </div>
                <form className="content-create-form" onSubmit={handleCreateContentCase}>
                  <label className="content-idea-field">
                    Core idea
                    <textarea
                      aria-label="Content core idea"
                      onChange={(event) => updateContentDraft("coreIdea", event.target.value)}
                      placeholder="Paste a project observation, client question, transcript note, or publication idea..."
                      rows={3}
                      value={contentDraft.coreIdea}
                    />
                  </label>
                  <label className="content-transcript-field">
                    Transcript
                    <textarea
                      aria-label="Content transcript"
                      onChange={(event) => updateContentDraft("transcript", event.target.value)}
                      placeholder="Paste the call fragment, site note, or rough voice transcript..."
                      rows={3}
                      value={contentDraft.transcript}
                    />
                  </label>
                  <label className="content-materials-field">
                    Missing materials
                    <textarea
                      aria-label="Content missing materials"
                      onChange={(event) => updateContentDraft("missingMaterials", event.target.value)}
                      placeholder="Plans, screenshots, photo approvals, client quote..."
                      rows={3}
                      value={contentDraft.missingMaterials}
                    />
                  </label>
                  <label>
                    Type
                    <select value={contentDraft.contentType} onChange={(event) => updateContentDraft("contentType", event.target.value)}>
                      <option value="case_study">Case study</option>
                      <option value="technical_solution">Technical solution</option>
                      <option value="client_story">Client story</option>
                      <option value="professional_thought">Professional thought</option>
                    </select>
                  </label>
                  <label>
                    Channels
                    <input
                      value={contentDraft.recommendedChannels}
                      onChange={(event) => updateContentDraft("recommendedChannels", event.target.value)}
                      placeholder="linkedin_de,telegram_ru"
                    />
                  </label>
                  <label>
                    Owner
                    <input value={contentDraft.owner} onChange={(event) => updateContentDraft("owner", event.target.value)} />
                  </label>
                  <div className="form-actions">
                    {contentSaveMessage ? <span className={`form-message ${contentSaveState}`}>{contentSaveMessage}</span> : null}
                    <button className="primary" disabled={contentSaveState === "saving" || !contentDraft.coreIdea.trim()} type="submit">
                      {contentSaveState === "saving" ? "Creating..." : "Create Case"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="panel content-list-panel">
                <div className="panel-head">
                  <div>
                    <h2>Content</h2>
                    <span className="table-summary">{contentList.total} cases</span>
                  </div>
                  <div className="table-tools">
                    <select
                      aria-label="Content status"
                      className="lead-sort"
                      onChange={(event) => setContentStatusFilter(event.target.value)}
                      value={contentStatusFilter}
                    >
                      <option value="">All status</option>
                      <option value="idea">Idea</option>
                      <option value="drafted">Drafted</option>
                      <option value="review">Review</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="published">Published</option>
                    </select>
                    <select
                      aria-label="Content type"
                      className="lead-sort content-type-filter"
                      onChange={(event) => setContentTypeFilter(event.target.value)}
                      value={contentTypeFilter}
                    >
                      <option value="">All types</option>
                      <option value="technical_solution">Technical</option>
                      <option value="case_study">Case study</option>
                      <option value="client_story">Client story</option>
                      <option value="professional_thought">Thought</option>
                    </select>
                    <input
                      aria-label="Content owner"
                      className="lead-search content-owner-filter"
                      onChange={(event) => setContentOwnerFilter(event.target.value)}
                      placeholder="Owner"
                      value={contentOwnerFilter}
                    />
                    <button
                      className="ghost"
                      disabled={!contentStatusFilter && !contentTypeFilter && !contentOwnerFilter}
                      onClick={() => {
                        setContentStatusFilter("");
                        setContentTypeFilter("");
                        setContentOwnerFilter("");
                      }}
                      type="button"
                    >
                      Reset
                    </button>
                    <button onClick={handleExportContent} type="button">
                      Export Content
                    </button>
                    <span className={`sync-state ${contentListState}`}>{syncStateLabel(contentListState)}</span>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Idea</th>
                      <th className="col-content-date">Date</th>
                      <th className="col-status">Status</th>
                      <th className="col-owner">Owner</th>
                      <th className="col-actions">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contentList.rows.map((contentCase) => (
                      <tr key={contentCase.id}>
                        <td>
                          {contentCase.coreIdea}
                          <br />
                          <span className="muted">{contentCase.detail}</span>
                        </td>
                        <td>{contentCase.caseDate}</td>
                        <td>
                          <span className="status project">{contentCase.status}</span>
                        </td>
                        <td>{contentCase.owner}</td>
                        <td className="row-actions">
                          <button
                            disabled={contentSaveState === "saving" || contentCase.status === "drafted" || contentCase.status === "published"}
                            onClick={() => handleDraftContentCase(contentCase.id)}
                            type="button"
                          >
                            {contentSaveState === "saving" ? "Drafting..." : "Draft"}
                          </button>
                          <button
                            disabled={contentSaveState === "saving" || contentCase.status === "review" || contentCase.status === "published"}
                            onClick={() => handleSubmitContentCaseForReview(contentCase.id)}
                            type="button"
                          >
                            {contentSaveState === "saving" ? "Submitting..." : "Submit Review"}
                          </button>
                          <button
                            disabled={contentSaveState === "saving" || contentCase.status === "scheduled" || contentCase.status === "published"}
                            onClick={() => handleScheduleContentCase(contentCase.id)}
                            type="button"
                          >
                            {contentSaveState === "saving" ? "Scheduling..." : "Schedule"}
                          </button>
                          <button
                            disabled={contentSaveState === "saving" || contentCase.status === "published"}
                            onClick={() => handlePublishContentCase(contentCase.id)}
                            type="button"
                          >
                            {contentSaveState === "saving" ? "Publishing..." : "Publish"}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {contentList.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={5}>
                          {contentListState === "loading" ? "Loading content cases..." : "No content cases match this view."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </section>
            </>
          ) : activeNavigation === "Price Table" ? (
            <>
              <div className="kpis price-kpis">
                <div className="kpi">
                  <div className="label">Price rows</div>
                  <div className="value">{priceTable.total}</div>
                  <div className="hint">Current filtered set</div>
                </div>
                <div className="kpi">
                  <div className="label">Min netto</div>
                  <div className="value">{priceTable.minNet}</div>
                  <div className="hint">LP1-4 baseline</div>
                </div>
                <div className="kpi">
                  <div className="label">Max brutto</div>
                  <div className="value">{priceTable.maxGross}</div>
                  <div className="hint">Client-facing estimate</div>
                </div>
              </div>

              <section className="panel price-table-panel">
                <div className="panel-head">
                  <div>
                    <h2>Price Table</h2>
                    <span className="table-summary">{priceTable.total} rows</span>
                  </div>
                  <div className="table-tools">
                    <input
                      aria-label="Price year"
                      className="lead-search price-year-filter"
                      onChange={(event) => setPriceTableYear(event.target.value)}
                      placeholder="Year"
                      value={priceTableYear}
                    />
                    <input
                      aria-label="Price BGF"
                      className="lead-search price-bgf-filter"
                      onChange={(event) => setPriceTableBgf(event.target.value)}
                      placeholder="BGF m2"
                      value={priceTableBgf}
                    />
                    <button
                      className="ghost"
                      disabled={priceTableYear === "2026" && !priceTableBgf}
                      onClick={() => {
                        setPriceTableYear("2026");
                        setPriceTableBgf("");
                      }}
                      type="button"
                    >
                      Reset
                    </button>
                    <span className={`sync-state ${priceTableState}`}>{syncStateLabel(priceTableState)}</span>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th className="col-price-range">BGF</th>
                      <th>Wohnflaeche</th>
                      <th>LP1-3</th>
                      <th>LP4</th>
                      <th>Total netto</th>
                      <th>Total brutto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {priceTable.rows.map((priceRow) => (
                      <tr key={priceRow.id}>
                        <td>{priceRow.bgfRange}</td>
                        <td>{priceRow.wohnflaecheApprox}</td>
                        <td>{priceRow.lp13Net}</td>
                        <td>{priceRow.lp4Net}</td>
                        <td>{priceRow.totalNet}</td>
                        <td>{priceRow.totalGross}</td>
                      </tr>
                    ))}
                    {priceTable.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={6}>
                          {priceTableState === "loading" ? "Loading price rows..." : "No price rows match this view."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </section>
            </>
          ) : activeNavigation === "Schedule" ? (
            <>
              <div className="kpis schedule-kpis">
                <div className="kpi">
                  <div className="label">Scheduled Actions</div>
                  <div className="value">{scheduledActions.total}</div>
                  <div className="hint">Visible automation queue</div>
                </div>
                <div className="kpi">
                  <div className="label">Scheduled</div>
                  <div className="value">{scheduledActions.scheduledTotal}</div>
                  <div className="hint">Waiting for review time</div>
                </div>
                <div className="kpi">
                  <div className="label">Review gates</div>
                  <div className="value">{scheduledActions.reviewRequiredTotal}</div>
                  <div className="hint">Approval before any client send</div>
                </div>
                <div className="kpi">
                  <div className="label">Draft</div>
                  <div className="value">{scheduledActions.draftTotal}</div>
                  <div className="hint">Needs confirmation</div>
                </div>
              </div>

              <section className="panel scheduled-actions-panel">
                <div className="panel-head">
                  <div>
                    <h2>Scheduled Actions</h2>
                    <span className="table-summary">Review-first follow-ups, research checks, and draft messages</span>
                  </div>
                  <span className={`sync-state ${scheduledActionState}`}>{syncStateLabel(scheduledActionState)}</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th className="col-schedule-date">Scheduled</th>
                      <th>Lead</th>
                      <th className="col-status">Status</th>
                      <th>Prompt and safety</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduledActions.rows.map((action) => (
                      <tr key={action.id}>
                        <td>
                          {action.title}
                          <br />
                          <span className="muted">{action.id} - {action.actionType} - {action.channel}</span>
                        </td>
                        <td>{action.scheduleLabel}</td>
                        <td>
                          {action.leadId}
                          <br />
                          <span className="muted">{action.clientId}</span>
                        </td>
                        <td>
                          <span className={action.status === "scheduled" ? "status active" : "status project"}>{action.status}</span>
                        </td>
                        <td>
                          {action.prompt}
                          <br />
                          <span className="muted">{action.safetyLabel}</span>
                        </td>
                      </tr>
                    ))}
                    {scheduledActions.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={5}>
                          {scheduledActionState === "loading" ? "Loading scheduled actions..." : "No scheduled actions yet."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </section>
            </>
          ) : activeNavigation === "Playbooks" ? (
            <>
              <div className="kpis playbook-kpis">
                <div className="kpi">
                  <div className="label">Playbooks</div>
                  <div className="value">{playbookLibrary.total}</div>
                  <div className="hint">Visible operating mechanics</div>
                </div>
                <div className="kpi">
                  <div className="label">Active</div>
                  <div className="value">{playbookLibrary.activeTotal}</div>
                  <div className="hint">Ready for current workflows</div>
                </div>
                <div className="kpi">
                  <div className="label">Review gates</div>
                  <div className="value">{playbookLibrary.reviewRequiredTotal}</div>
                  <div className="hint">Human approval before sending</div>
                </div>
                <div className="kpi">
                  <div className="label">Draft</div>
                  <div className="value">{playbookLibrary.draftTotal}</div>
                  <div className="hint">Next AI workflow candidates</div>
                </div>
              </div>

              <section className="panel playbook-prompt-panel">
                <div className="panel-head">
                  <div>
                    <h2>Prompt to Playbook</h2>
                    <span className="table-summary">Describe a custom pipeline and save it as a review-first draft</span>
                  </div>
                  <span className={`sync-state ${playbookPromptState === "error" ? "error" : playbookPromptState === "saved" ? "loaded" : playbookLibraryState}`}>
                    {playbookPromptState === "saving" ? "Saving" : playbookPromptState === "saved" ? "Saved" : syncStateLabel(playbookLibraryState)}
                  </span>
                </div>
                <form className="playbook-prompt-form" onSubmit={handleCreatePlaybookFromPrompt}>
                  <label>
                    Workflow prompt
                    <textarea
                      aria-label="Playbook prompt"
                      onChange={(event) => updatePlaybookPrompt(event.target.value)}
                      placeholder="Example: Every 10 days check a client's LinkedIn URL for a new post, draft a relevant email, and create a review task before anything is sent."
                      rows={4}
                      value={playbookPrompt}
                    />
                  </label>
                  <div className="form-actions">
                    {playbookPromptMessage ? <span className={`form-message ${playbookPromptState}`}>{playbookPromptMessage}</span> : null}
                    <button className="primary" disabled={playbookPromptState === "saving"} type="submit">
                      {playbookPromptState === "saving" ? "Saving..." : "Save Draft Playbook"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="panel playbook-library-panel">
                <div className="panel-head">
                  <div>
                    <h2>Playbook Library</h2>
                    <span className="table-summary">{playbookLibrary.total} workflow definitions</span>
                  </div>
                  <span className={`sync-state ${playbookLibraryState}`}>{syncStateLabel(playbookLibraryState)}</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Workflow</th>
                      <th>Trigger</th>
                      <th>Steps</th>
                      <th className="col-status">Status</th>
                      <th>Templates and outputs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playbookLibrary.rows.map((playbook) => (
                      <tr key={playbook.id}>
                        <td>
                          {playbook.name}
                          <br />
                          <span className="muted">{playbook.id} - {playbook.objective}</span>
                        </td>
                        <td>{playbook.trigger}</td>
                        <td>
                          <div className="step-list">
                            {playbook.steps.map((step) => (
                              <span key={step}>{step}</span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className={playbook.status === "active" ? "status active" : "status project"}>{playbook.status}</span>
                          <br />
                          <span className="muted">{playbook.safetyMode}</span>
                        </td>
                        <td>
                          {playbook.templatePreview}
                          <br />
                          <span className="muted">{playbook.outputs}</span>
                        </td>
                      </tr>
                    ))}
                    {playbookLibrary.rows.length === 0 ? (
                      <tr>
                        <td className="empty-row" colSpan={5}>
                          {playbookLibraryState === "loading" ? "Loading playbooks..." : "No playbooks defined yet."}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </section>

              <section className="panel template-editor-panel">
                <div className="panel-head">
                  <div>
                    <h2>Message Templates</h2>
                    <span className="table-summary">
                      {messageTemplateLibrary.total} editable templates - {messageTemplateLibrary.activeTotal} active
                    </span>
                  </div>
                  <span className={`sync-state ${playbookLibraryState}`}>{syncStateLabel(playbookLibraryState)}</span>
                </div>
                <div className="template-editor-grid">
                  <div className="template-list">
                    {messageTemplateLibrary.rows.map((template) => (
                      <button
                        className={template.id === selectedMessageTemplateId ? "template-card active" : "template-card"}
                        key={template.id}
                        onClick={() => handleSelectMessageTemplate(template.id)}
                        type="button"
                      >
                        <strong>{template.label}</strong>
                        <span>{template.meta}</span>
                        <span className={template.status === "active" ? "status active" : "status project"}>{template.status}</span>
                      </button>
                    ))}
                    {messageTemplateLibrary.rows.length === 0 ? (
                      <div className="empty-row">{playbookLibraryState === "loading" ? "Loading templates..." : "No templates defined yet."}</div>
                    ) : null}
                  </div>
                  <form className="template-editor-form" onSubmit={handleSaveMessageTemplate}>
                    <div className="template-editor-meta">
                      <span>{selectedMessageTemplate?.id ?? "No template selected"}</span>
                      <span>{selectedMessageTemplate?.safetyMode ?? "review_required"}</span>
                    </div>
                    <label>
                      Status
                      <select value={messageTemplateDraft.status} onChange={(event) => updateMessageTemplateDraft("status", event.target.value)}>
                        <option value="draft">Draft</option>
                        <option value="active">Active</option>
                        <option value="archived">Archived</option>
                      </select>
                    </label>
                    <label>
                      Subject
                      <input value={messageTemplateDraft.subject} onChange={(event) => updateMessageTemplateDraft("subject", event.target.value)} />
                    </label>
                    <label>
                      Body
                      <textarea
                        aria-label="Template body"
                        onChange={(event) => updateMessageTemplateDraft("body", event.target.value)}
                        rows={5}
                        value={messageTemplateDraft.body}
                      />
                    </label>
                    <div className="fact-list">
                      {(selectedMessageTemplate?.variables ?? []).map((variable) => (
                        <span key={variable}>{variable}</span>
                      ))}
                    </div>
                    <div className="form-actions">
                      {messageTemplateMessage ? <span className={`form-message ${messageTemplateSaveState}`}>{messageTemplateMessage}</span> : null}
                      <button className="primary" disabled={messageTemplateSaveState === "saving" || !selectedMessageTemplate} type="submit">
                        {messageTemplateSaveState === "saving" ? "Saving..." : "Save Template"}
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </>
          ) : (
            <>
          <div className="kpis workflow-kpis lead-kpis">
            {viewModel.dashboardMetrics.map((metric) => (
              <div className="kpi" key={metric.label}>
                <div className="label">{metric.label}</div>
                <div className="value">{metric.value}</div>
                <div className="hint">{metric.hint}</div>
              </div>
            ))}
          </div>

          <div className="lead-workspace-grid">
            <section className="panel lead-pipeline-panel">
              <div className="panel-head">
                <div>
                  <h2>Lead pipeline</h2>
                  <span className="table-summary">{leadTableSummary}</span>
                </div>
                <div className="table-tools">
                  <input
                    aria-label="Search leads"
                    className="lead-search"
                    onChange={(event) => handleSearchChange(event.target.value)}
                    placeholder="Search ID, client, request"
                    value={leadSearch}
                  />
                  <select
                    aria-label="Sort leads"
                    className="lead-sort"
                    onChange={(event) => handleSortChange(event.target.value as LeadSort)}
                    value={activeSort}
                  >
                    {leadSortOptions.map((sort) => (
                      <option key={sort} value={sort}>
                        {sort}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Page size"
                    className="lead-sort"
                    onChange={(event) => handlePageSizeChange(Number(event.target.value) as LeadPageSize)}
                    value={leadPageSize}
                  >
                    {leadPageSizeOptions.map((pageSize) => (
                      <option key={pageSize} value={pageSize}>
                        {pageSize} / page
                      </option>
                    ))}
                  </select>
                  <button className="ghost" disabled={!hasActiveTableControls || syncState === "loading"} onClick={resetLeadTableView} type="button">
                    Reset view
                  </button>
                  <div className="filters">
                    {leadFilterOptions.map((filter) => (
                      <button
                        className={filter === activeFilter ? "pill active" : "pill"}
                        key={filter}
                        onClick={() => handleFilterChange(filter)}
                        type="button"
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pagination">
                <button disabled={!leadPagination.canPrevious || syncState === "loading"} onClick={() => setLeadOffset(leadPagination.previousOffset)} type="button">
                  Prev
                </button>
                <span>{leadPagination.label}</span>
                {leadLoadingLabel ? <span className="loading-label">{leadLoadingLabel}</span> : null}
                <button disabled={!leadPagination.canNext || syncState === "loading"} onClick={() => setLeadOffset(leadPagination.nextOffset)} type="button">
                  Next
                </button>
              </div>
              <table>
                <thead>
                  <tr>
                    <th className="col-id">ID</th>
                    <th>Client</th>
                    <th className="col-request">Request</th>
                    <th className="col-bgf">BGF</th>
                    <th className="col-status">Status</th>
                    <th className="col-task">Next task</th>
                    <th className="col-owner">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLeadRows.map((lead) => (
                    <tr
                      className={lead.selected ? "selected" : undefined}
                      key={lead.id}
                      onClick={() => openLeadDetail(lead.id)}
                    >
                      <td>{lead.id}</td>
                      <td>
                        {lead.client}
                        <br />
                        <span className="muted">{lead.meta}</span>
                      </td>
                      <td>{lead.request}</td>
                      <td>{lead.bgf}</td>
                      <td>
                        <span className={`status ${lead.statusTone}`}>{lead.status}</span>
                      </td>
                      <td>
                        {lead.nextTask}
                        <br />
                        <span className="muted">{lead.nextTaskDate}</span>
                      </td>
                      <td>{lead.owner}</td>
                    </tr>
                  ))}
                  {visibleLeadRows.length === 0 ? (
                    <tr>
                      <td className="empty-row" colSpan={7}>
                        {syncState === "loading" ? loadingLeadRowsLabel : "No leads match this view."}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </section>

          </div>

          {isLeadDetailOpen ? (
            <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Lead detail">
              <div className="lead-detail-modal">
                <div className="modal-head">
                  <div>
                    <h2>{viewModel.selectedLead.title}</h2>
                    <span className="table-summary">Lead intake workspace</span>
                  </div>
                  <button aria-label="Close lead detail" onClick={() => setIsLeadDetailOpen(false)} type="button">
                    Close
                  </button>
                </div>
                <aside className="detail modal-detail">
              <section className="panel entity-card">
                <div className="entity-top">
                  <div>
                    <h2>{viewModel.selectedLead.title}</h2>
                    <p>{viewModel.selectedLead.subtitle}</p>
                  </div>
                  <span className={`status ${viewModel.selectedLead.statusTone}`}>{viewModel.selectedLead.status}</span>
                </div>
                <div className="status-editor">
                  <label htmlFor="lead-status">Lead status</label>
                  <select id="lead-status" value={statusDraft} onChange={(event) => handleStatusDraftChange(event.target.value)}>
                    {editableLeadStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                  <button disabled={statusSaveState === "saving" || statusDraft === viewModel.selectedLead.statusValue} onClick={handleSaveLeadStatus}>
                    {statusSaveState === "saving" ? "Saving..." : "Save Status"}
                  </button>
                  <button disabled={statusSaveState === "saving"} onClick={handlePreviewLeadPrice} type="button">
                    {statusSaveState === "saving" ? "Checking..." : "Preview Price"}
                  </button>
                  <button disabled={statusSaveState === "saving"} onClick={handleGenerateKpDraft} type="button">
                    {statusSaveState === "saving" ? "Drafting..." : "Generate KP Draft"}
                  </button>
                  <button disabled={statusSaveState === "saving"} onClick={handleRegisterKpDocument} type="button">
                    {statusSaveState === "saving" ? "Registering..." : "Register KP"}
                  </button>
                  <button disabled={statusSaveState === "saving"} onClick={handleRequestLeadMissingInfo} type="button">
                    {statusSaveState === "saving" ? "Creating..." : "Request Info"}
                  </button>
                  <button disabled={statusSaveState === "saving" || viewModel.selectedLead.statusValue === "kp_sent"} onClick={handleSendKp} type="button">
                    {statusSaveState === "saving" ? "Sending..." : "Mark KP Sent"}
                  </button>
                  {statusMessage ? <span className={`form-message ${statusSaveState}`}>{statusMessage}</span> : null}
                </div>
                <div className="fields">
                  {viewModel.selectedLead.fields.map((field) => (
                    <div className={field.full ? "field full" : "field"} key={field.label}>
                      <label>{field.label}</label>
                      <div className="input-like">{field.value}</div>
                    </div>
                  ))}
                </div>
                <div className="lead-intelligence">
                  <div className="lead-intelligence-head">
                    <div>
                      <span className="label">Lead intelligence</span>
                      <strong>{viewModel.selectedLead.intelligence.replyLanguage} response context</strong>
                    </div>
                    <span className="status project">AI ready</span>
                  </div>
                  <div className="language-strip">
                    <span>Preferred: {viewModel.selectedLead.intelligence.preferredLanguage}</span>
                    <span>Detected: {viewModel.selectedLead.intelligence.detectedLanguage}</span>
                    <span>Reply: {viewModel.selectedLead.intelligence.replyLanguage}</span>
                  </div>
                  <div className="intelligence-grid">
                    <div className="intelligence-block full">
                      <span>Original input</span>
                      <p>{viewModel.selectedLead.intelligence.originalInput}</p>
                    </div>
                    <div className="intelligence-block">
                      <span>AI summary</span>
                      <p>{viewModel.selectedLead.intelligence.summary}</p>
                    </div>
                    <div className="intelligence-block">
                      <span>Request understanding</span>
                      <p>{viewModel.selectedLead.intelligence.requestUnderstanding}</p>
                    </div>
                    <div className="intelligence-block">
                      <span>Missing information</span>
                      <p>{viewModel.selectedLead.intelligence.missingInformation}</p>
                    </div>
                    <div className="intelligence-block">
                      <span>Suggested next reply</span>
                      <p>{viewModel.selectedLead.intelligence.suggestedNextReply}</p>
                    </div>
                    <div className="intelligence-block full">
                      <span>Internal prompt notes</span>
                      <p>{viewModel.selectedLead.intelligence.sourcePrompt}</p>
                    </div>
                  </div>
                  <div className="fact-list">
                    {viewModel.selectedLead.intelligence.importantFacts.map((fact) => (
                      <span key={fact}>{fact}</span>
                    ))}
                  </div>
                  <div className="prompt-preview">Risks: {viewModel.selectedLead.intelligence.risksOrFlags}</div>
                </div>
                <form className="research-form" onSubmit={handleCreateResearchNote}>
                  <div className="lead-intelligence-head">
                    <div>
                      <span className="label">Assisted research</span>
                      <strong>Research Lead</strong>
                    </div>
                    <span className="status active">Review-first</span>
                  </div>
                  <div className="research-input-grid">
                    <label>
                      <span>Source</span>
                      <input
                        onChange={(event) => {
                          setResearchSource(event.target.value);
                          setResearchState("idle");
                          setResearchMessage("");
                        }}
                        value={researchSource}
                      />
                    </label>
                    <label>
                      <span>Public URL</span>
                      <input
                        onChange={(event) => {
                          setResearchSourceUrl(event.target.value);
                          setResearchState("idle");
                          setResearchMessage("");
                        }}
                        placeholder="https://..."
                        value={researchSourceUrl}
                      />
                    </label>
                  </div>
                  <textarea
                    aria-label="Research brief"
                    onChange={(event) => {
                      setResearchBrief(event.target.value);
                      setResearchState("idle");
                      setResearchMessage("");
                    }}
                    placeholder="Describe what to inspect and what kind of personalization hook you need."
                    rows={3}
                    value={researchBrief}
                  />
                  <div className="action-plan-actions">
                    {researchMessage ? <span className={`form-message ${researchState}`}>{researchMessage}</span> : <span />}
                    <button disabled={researchState === "saving" || !researchBrief.trim()} type="submit">
                      {researchState === "saving" ? "Creating..." : "Create Research"}
                    </button>
                  </div>
                </form>
                <form className="task-plan-form" onSubmit={handleCreateTaskPlan}>
                  <div className="lead-intelligence-head">
                    <div>
                      <span className="label">Safe scheduling</span>
                      <strong>Prompt to task plan</strong>
                    </div>
                    <span className="status active">Task only</span>
                  </div>
                  <div className="research-input-grid">
                    <label>
                      <span>Due date</span>
                      <input
                        onChange={(event) => {
                          setTaskPlanDueDate(event.target.value);
                          setTaskPlanState("idle");
                          setTaskPlanMessage("");
                        }}
                        type="date"
                        value={taskPlanDueDate}
                      />
                    </label>
                    <label>
                      <span>Mode</span>
                      <input readOnly value="review task, no client send" />
                    </label>
                  </div>
                  <textarea
                    aria-label="Task plan prompt"
                    onChange={(event) => {
                      setTaskPlanPrompt(event.target.value);
                      setTaskPlanState("idle");
                      setTaskPlanMessage("");
                    }}
                    placeholder="Example: next Tuesday morning, review the timber hook and ask only for the cadastral number."
                    rows={3}
                    value={taskPlanPrompt}
                  />
                  <div className="action-plan-actions">
                    {taskPlanMessage ? <span className={`form-message ${taskPlanState}`}>{taskPlanMessage}</span> : <span />}
                    <button disabled={taskPlanState === "saving" || !taskPlanPrompt.trim()} type="submit">
                      {taskPlanState === "saving" ? "Creating..." : "Create Task Plan"}
                    </button>
                  </div>
                </form>
                <form className="action-plan-form" onSubmit={handleCreateActionPlan}>
                  <label htmlFor="action-plan-prompt">
                    <span className="label">Custom approach</span>
                    <strong>Prompt to action plan</strong>
                  </label>
                  <textarea
                    id="action-plan-prompt"
                    onChange={(event) => {
                      setActionPlanPrompt(event.target.value);
                      setActionPlanState("idle");
                      setActionPlanMessage("");
                    }}
                    placeholder="Example: write a warmer German reply, mention the timber signal, then schedule a review tomorrow morning."
                    rows={4}
                    value={actionPlanPrompt}
                  />
                  <div className="action-plan-actions">
                    {actionPlanMessage ? <span className={`form-message ${actionPlanState}`}>{actionPlanMessage}</span> : <span />}
                    <button className="primary" disabled={actionPlanState === "saving" || !actionPlanPrompt.trim()} type="submit">
                      {actionPlanState === "saving" ? "Generating..." : "Generate Plan"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="panel section-list">
                <div className="tabs">
                  {leadDetailTabs.map((tab) => (
                    <button className={tab === activeDetailTab ? "tab active" : "tab"} key={tab} onClick={() => handleDetailTabChange(tab)} type="button">
                      {tab}
                      <span>{detailTabCounts[tab]}</span>
                    </button>
                  ))}
                </div>
                <div className="timeline">
                  {visibleDetailEvents.map((event) => (
                    <div className="event" key={event.title}>
                      <div className="event-head">
                        <strong>{event.title}</strong>
                        {event.type === "task" && event.id && event.status !== "done" ? (
                          <button disabled={taskActionState === "saving"} onClick={() => handleCompleteTask(event.id ?? "")} type="button">
                            Complete
                          </button>
                        ) : null}
                        {event.type === "plan" && event.id && event.status === "draft" ? (
                          <button disabled={planApprovalState === "saving"} onClick={() => handleApproveActionPlan(event.id ?? "")} type="button">
                            Approve
                          </button>
                        ) : null}
                      </div>
                      <span>{event.description}</span>
                    </div>
                  ))}
                  {visibleDetailEvents.length === 0 ? <div className="event empty-event">No {activeDetailTab.toLowerCase()} yet.</div> : null}
                  {taskActionMessage ? <span className={`form-message ${taskActionState}`}>{taskActionMessage}</span> : null}
                  {planApprovalMessage ? <span className={`form-message ${planApprovalState}`}>{planApprovalMessage}</span> : null}
                </div>
              </section>
                </aside>
              </div>
            </div>
          ) : null}
            </>
          )}
        </section>
      </main>

      <button className="support-fab" onClick={() => setIsSupportOpen(true)} type="button">
        Help
      </button>

      {isSupportOpen ? (
        <div className="support-popover" role="dialog" aria-modal="true" aria-label="Help and support">
          <form className="support-card" onSubmit={handleCreateFeedback}>
            <div className="support-card-head">
              <div>
                <h2>Help & feedback</h2>
                <span>Support, bugs, feature requests, and improvement ideas</span>
              </div>
              <button aria-label="Close support" onClick={() => setIsSupportOpen(false)} type="button">
                Close
              </button>
            </div>
            <textarea
              aria-label="Support message"
              onChange={(event) => {
                setFeedbackText(event.target.value);
                setFeedbackSaveState("idle");
                setFeedbackMessage("");
              }}
              placeholder={supportPlaceholder}
              value={feedbackText}
            />
            <div className="support-context">
              <span>Context</span>
              <strong>{supportContext}</strong>
            </div>
            <div className="form-actions">
              {feedbackMessage ? <span className={`form-message ${feedbackSaveState}`}>{feedbackMessage}</span> : null}
              <button className="primary" disabled={feedbackSaveState === "saving" || !feedbackText.trim()} type="submit">
                {feedbackSaveState === "saving" ? "Sending..." : "Send to Support"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
