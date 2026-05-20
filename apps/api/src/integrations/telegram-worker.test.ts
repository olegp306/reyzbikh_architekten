import { describe, expect, it, vi } from "vitest";
import type { OpenAiLeadParserClient } from "./openai-lead-parser";
import { processTelegramUpdates } from "./telegram-worker";

describe("Telegram worker", () => {
  it("creates CRM client and lead drafts for allowed Telegram messages", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "http://127.0.0.1:4100/api/clients") {
        return { ok: true, json: async () => ({ item: JSON.parse(String(init?.body)) }) };
      }

      if (url === "http://127.0.0.1:4100/api/leads") {
        return { ok: true, json: async () => ({ item: JSON.parse(String(init?.body)) }) };
      }

      if (url === "http://127.0.0.1:4100/api/activities") {
        return { ok: true, json: async () => ({ item: JSON.parse(String(init?.body)) }) };
      }

      if (url === "http://127.0.0.1:4100/api/tasks") {
        return { ok: true, json: async () => ({ item: JSON.parse(String(init?.body)) }) };
      }

      if (url.includes("/sendMessage")) {
        return { ok: true, json: async () => ({ ok: true }) };
      }

      throw new Error(`Unexpected URL ${url}`);
    });
    const parser: OpenAiLeadParserClient = {
      async parseLead() {
        return {
          clientName: "Fam. Schneider",
          language: "DE",
          requestType: "efh_standard",
          urgency: "high",
          temperature: "warm",
          bgfM2: 160,
          missingData: ["address"],
          summary: "EFH lead",
          suggestedReply: "Ask for address."
        };
      }
    };

    const result = await processTelegramUpdates(
      [
        {
          update_id: 10,
          message: {
            message_id: 5,
            date: 1779296400,
            chat: { id: 12345 },
            text: "Need EFH offer"
          }
        }
      ],
      {
        allowedChatIds: new Set(["12345"]),
        botToken: "telegram-token",
        crmApiBaseUrl: "http://127.0.0.1:4100",
        parser,
        fetchImpl: fetchMock as unknown as typeof fetch
      }
    );

    expect(result).toEqual({ processed: 1, ignored: 0, lastUpdateId: 10 });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4100/api/clients",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("\"id\":\"C-TG-12345-5\"")
      })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4100/api/leads",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("\"leadIntelligence\"")
      })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4100/api/activities",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("\"subject\":\"Telegram lead intake\"")
      })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4100/api/tasks",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("\"title\":\"Review Telegram lead draft\"")
      })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.telegram.org/bottelegram-token/sendMessage",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining("review task TASK-L-TG-12345-5")
      })
    );
  });
});
