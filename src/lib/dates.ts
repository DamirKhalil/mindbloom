// Calendar-day helpers. Day keys are "YYYY-MM-DD" strings in the Europe/Madrid calendar.
export const TZ = "Europe/Madrid";
export type DayKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function todayKey(now: Date = new Date()): DayKey {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function parseKey(k: DayKey) {
  const [y, m, d] = k.split("-").map(Number);
  return { y: y ?? 1970, m: m ?? 1, d: d ?? 1 };
}

export function makeKey(y: number, m: number, d: number): DayKey {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function isValidKey(k: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
  const { y, m, d } = parseKey(k);
  return makeKey(y, m, d) === k;
}

export function addDays(k: DayKey, n: number): DayKey {
  const { y, m, d } = parseKey(k);
  return makeKey(y, m, d + n);
}

export function addMonths(y: number, m: number, n: number) {
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1 };
}

/** Monday = 0 … Sunday = 6 */
export function weekday(k: DayKey): number {
  const { y, m, d } = parseKey(k);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/** 42 day keys (6 weeks, Monday first) covering the month. */
export function monthGrid(y: number, m: number): DayKey[] {
  const first = makeKey(y, m, 1);
  const start = addDays(first, -weekday(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

function fmt(k: DayKey, opts: Intl.DateTimeFormatOptions) {
  const { y, m, d } = parseKey(k);
  return new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC", ...opts }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}
export const formatLong = (k: DayKey) => fmt(k, { weekday: "long", day: "numeric", month: "long" });
export const formatDayMonth = (k: DayKey) => fmt(k, { day: "numeric", month: "long" });
export const formatShort = (k: DayKey) => fmt(k, { day: "numeric", month: "short" });
export function monthName(y: number, m: number) {
  const name = new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC", month: "long" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
  return name.charAt(0).toUpperCase() + name.slice(1);
}
export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function overlaps(k: DayKey, start: DayKey, end: DayKey) {
  return k >= start && k <= (end || start);
}
