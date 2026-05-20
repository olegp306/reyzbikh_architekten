export type ActionPlanPromptInput = {
  id: string;
  createdAt: string;
  leadId: string;
  clientId: string;
  prompt: string;
};

export type ParsedActionPlan = {
  objective: string;
  steps: string[];
  schedule: string;
  draftMessage: string;
};

export type ActionPlanDraft = ActionPlanPromptInput & {
  objective: string;
  steps: string;
  schedule: string;
  draftMessage: string;
  status: "draft";
  safetyMode: "review_required";
};

export type OpenAiActionPlanParserClient = {
  parseActionPlan(input: { prompt: string; leadId: string; clientId: string; createdAt: string }): Promise<ParsedActionPlan>;
};

export async function createActionPlanDraftFromPrompt(input: ActionPlanPromptInput, client: OpenAiActionPlanParserClient): Promise<ActionPlanDraft> {
  const parsed = await client.parseActionPlan({
    prompt: input.prompt,
    leadId: input.leadId,
    clientId: input.clientId,
    createdAt: input.createdAt
  });

  return {
    ...input,
    objective: parsed.objective,
    steps: parsed.steps.join("; "),
    schedule: parsed.schedule,
    draftMessage: parsed.draftMessage,
    status: "draft",
    safetyMode: "review_required"
  };
}

export function createOpenAiActionPlanParserClient(config: { apiKey: string; model: string; fetchImpl?: typeof fetch }): OpenAiActionPlanParserClient {
  const fetchImpl = config.fetchImpl ?? fetch;

  return {
    async parseActionPlan(input) {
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
                "Convert an operator prompt into a review-first CRM action plan. Never auto-send. Return JSON with objective, steps, schedule, and draftMessage."
            },
            {
              role: "user",
              content: `Lead: ${input.leadId}\nClient: ${input.clientId}\nCreated at: ${input.createdAt}\n\nPrompt:\n${input.prompt}`
            }
          ],
          text: {
            format: {
              type: "json_schema",
              name: "crm_action_plan",
              schema: {
                type: "object",
                additionalProperties: false,
                required: ["objective", "steps", "schedule", "draftMessage"],
                properties: {
                  objective: { type: "string" },
                  steps: { type: "array", items: { type: "string" } },
                  schedule: { type: "string" },
                  draftMessage: { type: "string" }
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

      return JSON.parse(body.output_text) as ParsedActionPlan;
    }
  };
}
