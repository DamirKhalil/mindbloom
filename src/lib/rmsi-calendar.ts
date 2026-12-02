// Official RMSI 2026–2027 school calendar (Europe/Madrid day keys).
// Dates cross-checked against the attached RMSI poster and Catalonia DOGC/edubcn breaks
// (Nadal 22.12.2026–07.01.2027, Setmana Santa 20–29.03.2027). Poster-only free days kept.
import { addDays, makeKey, weekday, type DayKey } from "@/lib/dates";

export type RmsiMark = "vacaciones" | "festivo" | "libre" | "local";

export type RmsiDay = {
  date: DayKey;
  mark: RmsiMark;
  title: string;
};

export type RmsiMonthId =
  | "sep"
  | "oct"
  | "nov"
  | "dec"
  | "jan"
  | "feb"
  | "mar"
  | "apr"
  | "may"
  | "jun"
  | "jul"
  | "aug";

export type RmsiMonth = {
  id: RmsiMonthId;
  label: string;
  star: string;
  year: number;
  month: number; // 1–12
  art: string;
  card: string;
};

export const RMSI_YEAR_LABEL = "2026 — 2027";
export const RMSI_POSTER = "/school/rmsi-2026-2027.jpg";
export const RMSI_GRID = "/school/rmsi-grid.jpg";

export const RMSI_MONTHS: RmsiMonth[] = [
  { id: "sep", label: "SEP.", star: "#d946ef", year: 2026, month: 9, art: "/school/months/sep-card.jpg", card: "/school/months/sep-card.jpg" },
  { id: "oct", label: "OCT.", star: "#84cc16", year: 2026, month: 10, art: "/school/months/oct-card.jpg", card: "/school/months/oct-card.jpg" },
  { id: "nov", label: "NOV.", star: "#ec4899", year: 2026, month: 11, art: "/school/months/nov-card.jpg", card: "/school/months/nov-card.jpg" },
  { id: "dec", label: "DEC.", star: "#ef4444", year: 2026, month: 12, art: "/school/months/dec-card.jpg", card: "/school/months/dec-card.jpg" },
  { id: "jan", label: "JAN.", star: "#a855f7", year: 2027, month: 1, art: "/school/months/jan-card.jpg", card: "/school/months/jan-card.jpg" },
  { id: "feb", label: "FEB.", star: "#65a30d", year: 2027, month: 2, art: "/school/months/feb-card.jpg", card: "/school/months/feb-card.jpg" },
  { id: "mar", label: "MAR.", star: "#c084fc", year: 2027, month: 3, art: "/school/months/mar-card.jpg", card: "/school/months/mar-card.jpg" },
  { id: "apr", label: "APR.", star: "#38bdf8", year: 2027, month: 4, art: "/school/months/apr-card.jpg", card: "/school/months/apr-card.jpg" },
  { id: "may", label: "MAY.", star: "#eab308", year: 2027, month: 5, art: "/school/months/may-card.jpg", card: "/school/months/may-card.jpg" },
  { id: "jun", label: "JUN.", star: "#f97316", year: 2027, month: 6, art: "/school/months/jun-card.jpg", card: "/school/months/jun-card.jpg" },
  { id: "jul", label: "JUL.", star: "#14b8a6", year: 2027, month: 7, art: "/school/months/jul-card.jpg", card: "/school/months/jul-card.jpg" },
  { id: "aug", label: "AUG.", star: "#3b82f6", year: 2027, month: 8, art: "/school/months/aug-card.jpg", card: "/school/months/aug-card.jpg" },
];

const MARK_COLOR: Record<RmsiMark, string> = {
  vacaciones: "#7dd3fc",
  festivo: "#fb923c",
  libre: "#7dd3fc",
  local: "#c084fc",
};

export const rmsiMarkColor = (m: RmsiMark) => MARK_COLOR[m];

function range(start: DayKey, end: DayKey, mark: RmsiMark, title: string): RmsiDay[] {
  const out: RmsiDay[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push({ date: d, mark, title });
  return out;
}

/** All highlighted non-school days on the RMSI poster (+ Catalonia Christmas/Easter full spans). */
export const RMSI_DAYS: RmsiDay[] = [
  { date: "2026-09-11", mark: "local", title: "Diada Nacional de Catalunya" },
  { date: "2026-09-24", mark: "libre", title: "La Mercè" },
  ...range("2026-09-28", "2026-09-30", "libre", "Días no lectivos"),
  { date: "2026-10-12", mark: "festivo", title: "Fiesta Nacional de España" },
  { date: "2026-12-08", mark: "festivo", title: "La Inmaculada Concepción" },
  // Poster marks from 21 Dec; Catalonia Nadal is 22 Dec–7 Jan — cover the union.
  ...range("2026-12-21", "2027-01-07", "vacaciones", "Vacaciones de Navidad"),
  { date: "2026-12-25", mark: "festivo", title: "Navidad" },
  { date: "2027-01-01", mark: "festivo", title: "Año Nuevo" },
  { date: "2027-01-06", mark: "festivo", title: "Reyes" },
  { date: "2027-02-08", mark: "libre", title: "Día no lectivo" },
  ...range("2027-02-22", "2027-02-28", "vacaciones", "Carnaval / días no lectivos"),
  { date: "2027-03-19", mark: "libre", title: "Día no lectivo" },
  // Poster Holy Week block + Catalonia Setmana Santa 20–29 Mar.
  ...range("2027-03-20", "2027-03-29", "vacaciones", "Vacaciones de Semana Santa"),
  { date: "2027-03-26", mark: "festivo", title: "Viernes Santo" },
  { date: "2027-04-23", mark: "libre", title: "Día no lectivo" },
  { date: "2027-04-30", mark: "libre", title: "Día no lectivo" },
  { date: "2027-05-01", mark: "festivo", title: "Fiesta del Trabajo" },
  ...range("2027-05-17", "2027-05-18", "libre", "Días no lectivos"),
  ...range("2027-05-24", "2027-05-25", "libre", "Días no lectivos"),
  { date: "2027-06-24", mark: "local", title: "Sant Joan" },
];

const byDate = (() => {
  const m = new Map<string, RmsiDay>();
  // Later entries override for the same date (festivo label on a vacation day).
  for (const d of RMSI_DAYS) m.set(d.date, d);
  return m;
})();

export function rmsiDay(date: string): RmsiDay | null {
  return byDate.get(date) ?? null;
}

/** School closed for lessons (clubs may still run). */
export function rmsiNoSchool(date: string): RmsiDay | null {
  return rmsiDay(date);
}

export function rmsiMonthForDate(date: string): RmsiMonth | null {
  const [ys, ms] = date.split("-");
  const y = Number(ys);
  const m = Number(ms);
  return RMSI_MONTHS.find((x) => x.year === y && x.month === m) ?? null;
}

export function monthDayKeys(year: number, month: number): (DayKey | null)[] {
  const first = makeKey(year, month, 1);
  const startPad = weekday(first); // Mon=0
  const nextMonth = month === 12 ? makeKey(year + 1, 1, 1) : makeKey(year, month + 1, 1);
  const lastKey = addDays(nextMonth, -1);
  const lastDay = Number(lastKey.slice(8));
  const cells: (DayKey | null)[] = Array.from({ length: startPad }, () => null);
  for (let d = 1; d <= lastDay; d++) cells.push(makeKey(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export const RMSI_WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"] as const;

export const RMSI_MARK_LABEL: Record<RmsiMark, string> = {
  vacaciones: "Каникулы",
  festivo: "Праздник",
  libre: "Неучебный день",
  local: "Местный праздник",
};
