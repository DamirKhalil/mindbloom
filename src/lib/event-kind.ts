// Event theme from the title, used for the illustration, colour and caption. Pure; tested.
export type EventKind = "study" | "meeting" | "trip" | "health" | "sport" | "family" | "other";

const RULES: [EventKind, RegExp][] = [
  ["study", /(заняти|урок|курс|школ|программир|учеб|лекци|экзамен|кружок|репетитор|домашн)/i],
  ["trip", /(поезд|рейс|самол|вокзал|аэропорт|дорог|отъезд|трансфер|отпуск|путешеств)/i],
  ["health", /(врач|доктор|стомат|клиник|анализ|педиатр|прием|приём)/i],
  ["sport", /(трениров|спорт|бассейн|плаван|футбол|йог|танц|бег)/i],
  ["family", /(семь|семей|мама|папа|дет|сад|родител)/i],
  ["meeting", /(встреч|кофе|обед|ужин|звон|созвон|собрани|переговор|день рожд)/i],
];

export function eventKind(title: string): EventKind {
  for (const [k, re] of RULES) if (re.test(title)) return k;
  return "other";
}

export const KIND_LABEL: Record<EventKind, string> = {
  study: "Учёба",
  meeting: "Встреча",
  trip: "Поездка",
  health: "Здоровье",
  sport: "Спорт",
  family: "Семья",
  other: "Дело",
};

/** Quiet-day cards: shared paper fill + kind accent stripe (see styles.css). */
export const KIND_BG: Record<EventKind, string> = {
  study: "event-card-quiet event-card-accent-study",
  meeting: "event-card-quiet event-card-accent-meeting",
  trip: "event-card-quiet event-card-accent-trip",
  health: "event-card-quiet event-card-accent-health",
  sport: "event-card-quiet event-card-accent-sport",
  family: "event-card-quiet event-card-accent-family",
  other: "event-card-quiet event-card-accent-other",
};

export type DayEvent = {
  key: string;
  localId?: string | undefined;
  title: string;
  date: string;
  start?: string | undefined;
  end?: string | undefined;
  place?: string | undefined;
  source: "local" | "google" | "demo";
  /** Google account label(s) the event came from. */
  account?: string | undefined;
  accountIds?: string[] | undefined;
};

/** Merge local + Google events; drops a Google copy when a local one has the same date, time and title. Sorted, all-day first. */
export function mergeEvents(local: DayEvent[], google: DayEvent[]): DayEvent[] {
  const sig = (e: DayEvent) => `${e.date}|${e.start ?? ""}|${e.title.trim().toLowerCase()}`;
  const seen = new Set(local.map(sig));
  const out = [...local];
  const byGoogle = new Map<string, DayEvent>();
  for (const g of google) {
    const k = sig(g);
    const prev = byGoogle.get(k);
    // The same event visible in two family accounts is shown once, naming both.
    if (prev) {
      if (g.account && !prev.account?.split(" · ").includes(g.account)) prev.account = [prev.account, g.account].filter(Boolean).join(" · ");
      prev.accountIds = [...new Set([...(prev.accountIds ?? []), ...(g.accountIds ?? [])])];
      continue;
    }
    if (seen.has(k)) continue;
    seen.add(k);
    const copy = { ...g };
    byGoogle.set(k, copy);
    out.push(copy);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? "").localeCompare(b.start ?? ""));
}
