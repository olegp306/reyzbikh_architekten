import { describe, expect, it } from "vitest";
import { createActionPlanDraftFromPrompt, type OpenAiActionPlanParserClient } from "./openai-action-plan-parser";

describe("OpenAI action plan parser", () => {
  it("turns a descriptive prompt into a review-first action plan draft", async () => {
    const client: OpenAiActionPlanParserClient = {
      async parseActionPlan() {
        return {
          objective: "Personalized German follow-up based on timber-construction interest.",
          steps: [
            "Draft German follow-up",
            "Schedule human review in three days",
            "Check public posts again after ten days"
          ],
          schedule: "Review on 2026-05-23; research check every 10 days",
          draftMessage: "Guten Tag Familie Mueller, ich wollte kurz nachfragen, ob Holzbau weiterhin im Fokus steht."
        };
      }
    };

    const draft = await createActionPlanDraftFromPrompt(
      {
        id: "AP-MANUAL-001",
        createdAt: "2026-05-20T18:00:00.000Z",
        leadId: "L-2026-014",
        clientId: "C-2026-009",
        prompt: "Use timber research hook, follow up in German in three days, then check public posts after ten days."
      },
      client
    );

    expect(draft).toEqual({
      id: "AP-MANUAL-001",
      createdAt: "2026-05-20T18:00:00.000Z",
      leadId: "L-2026-014",
      clientId: "C-2026-009",
      prompt: "Use timber research hook, follow up in German in three days, then check public posts after ten days.",
      objective: "Personalized German follow-up based on timber-construction interest.",
      steps: "Draft German follow-up; Schedule human review in three days; Check public posts again after ten days",
      schedule: "Review on 2026-05-23; research check every 10 days",
      draftMessage: "Guten Tag Familie Mueller, ich wollte kurz nachfragen, ob Holzbau weiterhin im Fokus steht.",
      status: "draft",
      safetyMode: "review_required"
    });
  });
});
