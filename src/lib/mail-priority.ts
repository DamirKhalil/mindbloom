// Rule-based mail priority for the inbox cards (no AI). Pure; tested.
export type MailPriority = "high" | "reply" | "medium" | "low";

export type MailPriorityMeta = {
  id: MailPriority;
  label: string;
  accent: string;
  tagClass: string;
};

export const MAIL_PRIORITY: Record<MailPriority, MailPriorityMeta> = {
  high: { id: "high", label: "Высокий", accent: "oklch(0.62 0.19 25)", tagClass: "mail-tag-high" },
  reply: { id: "reply", label: "Требует ответа", accent: "oklch(0.72 0.16 55)", tagClass: "mail-tag-reply" },
  medium: { id: "medium", label: "Средний", accent: "oklch(0.62 0.12 240)", tagClass: "mail-tag-medium" },
  low: { id: "low", label: "Обычное", accent: "oklch(0.72 0.1 350)", tagClass: "mail-tag-low" },
};

export function mailPriority(input: {
  subject: string;
  snippet?: string | null;
  unread?: boolean | null;
}): MailPriority {
  const text = `${input.subject ?? ""} ${input.snippet ?? ""}`.toLowerCase();
  if (/(важн|urgent|asap|срочно|⚠️|deadline|критич|немедлен)/i.test(text)) return "high";
  if (
    input.unread &&
    /(ответ|reply|подтверд|rsvp|прошу|нужно ответить|ожидаю|дайте знать|\?)/i.test(text)
  ) {
    return "reply";
  }
  if (input.unread) return "medium";
  return "low";
}

export function senderInitial(raw: string): string {
  const name = (raw.split("<")[0]?.trim() || raw).trim();
  const letter = name.charAt(0);
  return letter ? letter.toUpperCase() : "?";
}

export function senderLabel(raw: string): string {
  const name = raw.split("<")[0]?.trim();
  return name || raw;
}
