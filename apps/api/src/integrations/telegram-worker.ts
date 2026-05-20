import { createLeadDraftFromTelegramText, createOpenAiLeadParserClient, type LeadDraft, type OpenAiLeadParserClient } from "./openai-lead-parser";
import {
  createAllowedTelegramMessages,
  fetchTelegramUpdates,
  parseAllowedChatIds,
  sendTelegramMessage,
  type TelegramUpdate
} from "./telegram-polling";

export type TelegramWorkerConfig = {
  allowedChatIds: Set<string>;
  botToken: string;
  crmApiBaseUrl: string;
  parser: OpenAiLeadParserClient;
  fetchImpl?: typeof fetch;
};

export type TelegramWorkerResult = {
  processed: number;
  ignored: number;
  lastUpdateId?: number;
};

async function postCrmRecord(baseUrl: string, resource: "clients" | "leads" | "activities" | "tasks", body: unknown, fetchImpl: typeof fetch): Promise<void> {
  const response = await fetchImpl(`${baseUrl}/api/${resource}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`CRM ${resource} create failed: ${response.status} ${response.statusText}`);
  }
}

async function persistLeadDraft(draft: LeadDraft, config: TelegramWorkerConfig): Promise<void> {
  const fetchImpl = config.fetchImpl ?? fetch;
  const taskId = `TASK-${draft.lead.id}`;
  await postCrmRecord(config.crmApiBaseUrl, "clients", draft.client, fetchImpl);
  await postCrmRecord(config.crmApiBaseUrl, "leads", draft.lead, fetchImpl);
  await postCrmRecord(
    config.crmApiBaseUrl,
    "activities",
    {
      id: `ACT-${draft.lead.id}`,
      createdAt: `${draft.lead.createdDate}T00:00:00.000Z`,
      activityDate: draft.lead.createdDate,
      relatedEntityType: "lead",
      relatedEntityId: draft.lead.id,
      clientId: draft.client.id,
      leadId: draft.lead.id,
      activityType: "system_note",
      direction: "inbound",
      channel: "telegram",
      subject: "Telegram lead intake",
      summary: `Captured Telegram message as ${draft.lead.id}. Suggested reply remains review-first.`,
      owner: "Assistant"
    },
    fetchImpl
  );
  await postCrmRecord(
    config.crmApiBaseUrl,
    "tasks",
    {
      id: taskId,
      createdAt: `${draft.lead.createdDate}T00:00:00.000Z`,
      dueDate: draft.lead.createdDate,
      owner: "Katya",
      relatedEntityType: "lead",
      relatedEntityId: draft.lead.id,
      clientId: draft.client.id,
      leadId: draft.lead.id,
      taskType: "manual_review",
      priority: draft.lead.urgency,
      title: "Review Telegram lead draft",
      description: `${draft.lead.leadIntelligence.summary} Suggested reply: ${draft.lead.leadIntelligence.suggestedNextReply}`,
      sourceWorkflow: "TELEGRAM_INTAKE",
      status: "open"
    },
    fetchImpl
  );

  return;
}

export async function processTelegramUpdates(updates: TelegramUpdate[], config: TelegramWorkerConfig): Promise<TelegramWorkerResult> {
  const fetchImpl = config.fetchImpl ?? fetch;
  const allowedMessages = createAllowedTelegramMessages(updates, config.allowedChatIds);
  let processed = 0;

  for (const message of allowedMessages) {
    const draft = await createLeadDraftFromTelegramText(message, config.parser);
    await persistLeadDraft(draft, config);
    await sendTelegramMessage({
      botToken: config.botToken,
      chatId: message.chatId,
      text: `Lead draft ${draft.lead.id} created for review with review task TASK-${draft.lead.id}. Safety mode: ${draft.safetyMode}.`,
      fetchImpl
    });
    processed += 1;
  }

  return {
    processed,
    ignored: updates.length - allowedMessages.length,
    lastUpdateId: updates.length > 0 ? Math.max(...updates.map((update) => update.update_id)) : undefined
  };
}

export async function runTelegramWorkerOnce(config: {
  allowedChatIds: Set<string>;
  botToken: string;
  crmApiBaseUrl: string;
  parser: OpenAiLeadParserClient;
  offset?: number;
  fetchImpl?: typeof fetch;
}): Promise<TelegramWorkerResult> {
  const updates = await fetchTelegramUpdates({
    botToken: config.botToken,
    offset: config.offset,
    fetchImpl: config.fetchImpl
  });

  return processTelegramUpdates(updates, config);
}

export async function runTelegramWorkerFromEnv(env = process.env): Promise<TelegramWorkerResult> {
  const botToken = env.TELEGRAM_BOT_TOKEN;
  const apiKey = env.OPENAI_API_KEY;

  if (!botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is required");
  }

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required");
  }

  return runTelegramWorkerOnce({
    allowedChatIds: parseAllowedChatIds(env.TELEGRAM_ALLOWED_CHAT_IDS),
    botToken,
    crmApiBaseUrl: env.CRM_API_BASE_URL ?? "http://127.0.0.1:4100",
    parser: createOpenAiLeadParserClient({
      apiKey,
      model: env.OPENAI_MODEL ?? "gpt-4o-mini"
    })
  });
}

if (process.argv[1]?.endsWith("telegram-worker.ts")) {
  runTelegramWorkerFromEnv()
    .then((result) => {
      console.log(`Telegram worker processed ${result.processed}, ignored ${result.ignored}`);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
}
