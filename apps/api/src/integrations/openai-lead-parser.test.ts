import { describe, expect, it } from "vitest";
import { createLeadDraftFromTelegramText, type OpenAiLeadParserClient } from "./openai-lead-parser";

describe("OpenAI lead parser", () => {
  it("turns Telegram text into a review-first lead draft", async () => {
    const client: OpenAiLeadParserClient = {
      async parseLead() {
        return {
          clientName: "Fam. Schneider",
          language: "DE",
          requestType: "efh_standard",
          urgency: "high",
          temperature: "warm",
          bgfM2: 160,
          projectAddress: "Rosenheim",
          missingData: ["cadastral number", "desired start date"],
          summary: "Private EFH inquiry near Rosenheim with approximate 160 m2 BGF.",
          suggestedReply: "Ask for cadastral number and desired start date before KP."
        };
      }
    };

    const draft = await createLeadDraftFromTelegramText(
      {
        messageId: 33,
        chatId: "12345",
        text: "Hallo, wir planen ein EFH in Rosenheim, ca. 160 qm BGF. Was kostet LP1-4?",
        receivedAt: "2026-05-20T17:00:00.000Z"
      },
      client
    );

    expect(draft).toMatchObject({
      client: {
        name: "Fam. Schneider",
        language: "DE",
        source: "telegram",
        notes: "Private EFH inquiry near Rosenheim with approximate 160 m2 BGF."
      },
      lead: {
        temperature: "warm",
        requestType: "efh_standard",
        urgency: "high",
        bgfM2: 160,
        projectAddress: "Rosenheim",
        isStandard: true,
        status: "new",
        outcome: "unknown",
        rawInput: "Hallo, wir planen ein EFH in Rosenheim, ca. 160 qm BGF. Was kostet LP1-4?",
        preferredLanguage: "DE",
        detectedLanguage: "DE",
        replyLanguage: "DE",
        leadIntelligence: {
          summary: "Private EFH inquiry near Rosenheim with approximate 160 m2 BGF.",
          requestUnderstanding: "efh_standard request captured from Telegram.",
          missingInformation: "cadastral number, desired start date",
          suggestedNextReply: "Ask for cadastral number and desired start date before KP.",
          internalPromptNotes: "Source: Telegram. Keep DE reply review-first before sending."
        },
        missingData: "cadastral number, desired start date"
      },
      intelligence: {
        summary: "Private EFH inquiry near Rosenheim with approximate 160 m2 BGF.",
        suggestedReply: "Ask for cadastral number and desired start date before KP."
      },
      safetyMode: "review_required"
    });
    expect(draft.client.id).toMatch(/^C-TG-12345-33$/);
    expect(draft.lead.id).toMatch(/^L-TG-12345-33$/);
  });
});
