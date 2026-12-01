/** Classify a Gmail row for the MindBloom mail board. Pure; tested. */
export type MailKind = "reply" | "action" | "calendar" | "news" | "other";

const RULES: [MailKind, RegExp][] = [
  ["calendar", /(календар|при[её]м|встреч|напоминан|запишитесь|запись на|расписан|педиатр|врач|слот)/i],
  ["action", /(возврат|заказ|оплат|действи|подписк|счет|счёт|доставк|оформит|проверьте|нужно сделать)/i],
  ["reply", /(ответ|ответь|rsvp|прошу сообщ|нужен ответ|требуется ответ|пожалуйста,? ответь|подтверд(?!ите способ))/i],
  ["news", /(новост|рассылк|дайджест|newsletter|unsubscribe|отписаться|еженедельн)/i],
];

export function mailKind(subject: string, snippet = ""): MailKind {
  const text = `${subject}\n${snippet}`;
  for (const [k, re] of RULES) if (re.test(text)) return k;
  return "other";
}

export const MAIL_KIND_LABEL: Record<MailKind, string> = {
  reply: "Требуют ответа",
  action: "Действие",
  calendar: "В календарь",
  news: "Новости",
  other: "Письмо",
};

export const MAIL_FILTERS = [
  { id: "all", label: "Все" },
  { id: "reply", label: "Требуют ответа" },
  { id: "action", label: "Действия и задачи" },
  { id: "calendar", label: "В календарь" },
  { id: "news", label: "Новости" },
] as const;

export type MailFilter = (typeof MAIL_FILTERS)[number]["id"];

export function primaryActionLabel(kind: MailKind): string {
  switch (kind) {
    case "reply":
      return "Ответить";
    case "action":
      return "Открыть";
    case "calendar":
      return "Добавить в календарь";
    case "news":
      return "Читать";
    default:
      return "Открыть";
  }
}
