export type TelegramLeadMessage = {
  messageId: number;
  chatId: string;
  text: string;
  receivedAt: string;
};

export type ParsedLeadInput = {
  clientName: string;
  language: "RU" | "DE" | "EN" | "mixed" | "unknown";
  requestType: "efh_standard" | "efh_bauvoranfrage" | "bautraeger_mfh" | "consultation" | "other";
  urgency: "low" | "medium" | "high" | "urgent";
  temperature: "cold" | "warm" | "hot" | "unknown";
  bgfM2?: number;
  projectAddress?: string;
  missingData: string[];
  summary: string;
  suggestedReply: string;
};

export type OpenAiLeadParserClient = {
  parseLead(input: { text: string; receivedAt: string }): Promise<ParsedLeadInput>;
};

export type LeadDraft = {
  client: {
    id: string;
    createdDate: string;
    name: string;
    clientType: "private" | "bautraeger" | "partner" | "supplier" | "authority" | "unknown";
    language: ParsedLeadInput["language"];
    source: "telegram";
    notes: string;
  };
  lead: {
    id: string;
    clientId: string;
    createdDate: string;
    temperature: ParsedLeadInput["temperature"];
    requestType: ParsedLeadInput["requestType"];
    urgency: ParsedLeadInput["urgency"];
    bgfM2?: number;
    projectAddress?: string;
    isStandard: boolean;
    status: "new";
    outcome: "unknown";
    rawInput: string;
    preferredLanguage: ParsedLeadInput["language"];
    detectedLanguage: ParsedLeadInput["language"];
    replyLanguage: ParsedLeadInput["language"];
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
    missingData: string;
  };
  intelligence: {
    summary: string;
    suggestedReply: string;
  };
  safetyMode: "review_required";
};

function safeIdentifierPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").slice(-12) || "chat";
}

function dateOnly(value: string): string {
  return value.slice(0, 10);
}

export async function createLeadDraftFromTelegramText(message: TelegramLeadMessage, client: OpenAiLeadParserClient): Promise<LeadDraft> {
  const parsed = await client.parseLead({ text: message.text, receivedAt: message.receivedAt });
  const suffix = `${safeIdentifierPart(message.chatId)}-${message.messageId}`;
  const clientId = `C-TG-${suffix}`;
  const leadId = `L-TG-${suffix}`;

  return {
    client: {
      id: clientId,
      createdDate: dateOnly(message.receivedAt),
      name: parsed.clientName,
      clientType: parsed.requestType === "bautraeger_mfh" ? "bautraeger" : "private",
      language: parsed.language,
      source: "telegram",
      notes: parsed.summary
    },
    lead: {
      id: leadId,
      clientId,
      createdDate: dateOnly(message.receivedAt),
      temperature: parsed.temperature,
      requestType: parsed.requestType,
      urgency: parsed.urgency,
      bgfM2: parsed.bgfM2,
      projectAddress: parsed.projectAddress,
      isStandard: parsed.requestType === "efh_standard",
      status: "new",
      outcome: "unknown",
      rawInput: message.text,
      preferredLanguage: parsed.language,
      detectedLanguage: parsed.language,
      replyLanguage: parsed.language,
      leadIntelligence: {
        summary: parsed.summary,
        clientProfile: `${parsed.clientName} from Telegram intake.`,
        requestUnderstanding: `${parsed.requestType} request captured from Telegram.`,
        knownFacts: [
          parsed.bgfM2 ? `BGF ${parsed.bgfM2} m2` : undefined,
          parsed.projectAddress ? `Location ${parsed.projectAddress}` : undefined,
          `Urgency ${parsed.urgency}`,
          `Temperature ${parsed.temperature}`
        ]
          .filter(Boolean)
          .join("; "),
        missingInformation: parsed.missingData.join(", ") || "-",
        risksOrFlags: "Telegram intake draft; verify extraction before any client-facing response.",
        suggestedNextReply: parsed.suggestedReply,
        internalPromptNotes: `Source: Telegram. Keep ${parsed.language} reply review-first before sending.`
      },
      missingData: parsed.missingData.join(", ")
    },
    intelligence: {
      summary: parsed.summary,
      suggestedReply: parsed.suggestedReply
    },
    safetyMode: "review_required"
  };
}

export function createOpenAiLeadParserClient(config: { apiKey: string; model: string; fetchImpl?: typeof fetch }): OpenAiLeadParserClient {
  const fetchImpl = config.fetchImpl ?? fetch;

  return {
    async parseLead(input) {
      const response = await fetchImpl("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: config.model,
          input: [
            {
              role: "system",
              content:
                "Extract an architecture CRM lead from the user's message. Return only JSON with clientName, language, requestType, urgency, temperature, bgfM2, projectAddress, missingData, summary, suggestedReply."
            },
            {
              role: "user",
              content: `Received at ${input.receivedAt}\n\n${input.text}`
            }
          ],
          text: {
            format: {
              type: "json_schema",
              name: "architecture_lead",
              schema: {
                type: "object",
                additionalProperties: false,
                required: ["clientName", "language", "requestType", "urgency", "temperature", "missingData", "summary", "suggestedReply"],
                properties: {
                  clientName: { type: "string" },
                  language: { type: "string", enum: ["RU", "DE", "EN", "mixed", "unknown"] },
                  requestType: { type: "string", enum: ["efh_standard", "efh_bauvoranfrage", "bautraeger_mfh", "consultation", "other"] },
                  urgency: { type: "string", enum: ["low", "medium", "high", "urgent"] },
                  temperature: { type: "string", enum: ["cold", "warm", "hot", "unknown"] },
                  bgfM2: { type: "number" },
                  projectAddress: { type: "string" },
                  missingData: { type: "array", items: { type: "string" } },
                  summary: { type: "string" },
                  suggestedReply: { type: "string" }
                }
              }
            }
          }
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI request failed: ${response.status} ${response.statusText}`);
      }

      const body = (await response.json()) as { output_text?: string };
      if (!body.output_text) {
        throw new Error("OpenAI response did not include output_text");
      }

      return JSON.parse(body.output_text) as ParsedLeadInput;
    }
  };
}
