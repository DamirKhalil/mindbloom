import { describe, expect, it } from "vitest";
import { mailPriority, senderInitial, senderLabel } from "@/lib/mail-priority";

describe("mailPriority", () => {
  it("marks important subjects high", () => {
    expect(mailPriority({ subject: "⚠️ ВАЖНО: документы", unread: true })).toBe("high");
  });
  it("marks reply-needed unread mail", () => {
    expect(mailPriority({ subject: "Нужен ваш ответ", snippet: "подтвердите", unread: true })).toBe("reply");
  });
  it("defaults unread to medium and read to low", () => {
    expect(mailPriority({ subject: "Новости", unread: true })).toBe("medium");
    expect(mailPriority({ subject: "Новости", unread: false })).toBe("low");
  });
  it("parses sender label and initial", () => {
    expect(senderLabel("Елена <elena@example.com>")).toBe("Елена");
    expect(senderInitial("Дамир <d@x.com>")).toBe("Д");
  });
});
