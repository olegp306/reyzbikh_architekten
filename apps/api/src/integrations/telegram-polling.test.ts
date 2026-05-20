import { describe, expect, it } from "vitest";
import { createAllowedTelegramMessages, parseAllowedChatIds, type TelegramUpdate } from "./telegram-polling";

describe("Telegram polling", () => {
  it("parses comma-separated allowed chat ids", () => {
    expect(parseAllowedChatIds("123, 456,,789")).toEqual(new Set(["123", "456", "789"]));
  });

  it("accepts text messages from allowed chats and ignores everything else", () => {
    const updates: TelegramUpdate[] = [
      {
        update_id: 100,
        message: {
          message_id: 33,
          date: 1779296400,
          chat: { id: 12345 },
          text: "Need LP1-4 for an EFH."
        }
      },
      {
        update_id: 101,
        message: {
          message_id: 34,
          date: 1779296500,
          chat: { id: 99999 },
          text: "Disallowed chat"
        }
      },
      {
        update_id: 102,
        message: {
          message_id: 35,
          date: 1779296600,
          chat: { id: 12345 }
        }
      }
    ];

    expect(createAllowedTelegramMessages(updates, new Set(["12345"]))).toEqual([
      {
        updateId: 100,
        messageId: 33,
        chatId: "12345",
        text: "Need LP1-4 for an EFH.",
        receivedAt: "2026-05-20T17:00:00.000Z"
      }
    ]);
  });
});
