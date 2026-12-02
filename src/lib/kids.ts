// Private account schedule. Old subject timestamps remain readable, but are not displayed or edited.
import { z } from "zod";
import { weekday } from "./dates";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "время ЧЧ:ММ");
const item = z.object({
  title: z.string().trim().min(1).max(120),
  start: hm.optional(),
  end: hm.optional(),
});
const dayMap = z.object(
  Object.fromEntries(DAYS.map((d) => [d, z.array(item).max(20).optional()])) as Record<
    Day,
    z.ZodOptional<z.ZodArray<typeof item>>
  >,
);

export const kidsSchema = z.object({
  children: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        school: z
          .object({ start: hm, end: hm })
          .refine((w) => w.end > w.start, "Окончание школы должно быть позже начала")
          .default({ start: "09:00", end: "16:45" }),
        lessons: dayMap.default({}),
        clubs: z
          .array(item.extend({ day: z.enum(DAYS) }))
          .max(40)
          .default([]),
        kit: z
          .object({
            sport: z.array(z.enum(DAYS)).default([]),
            swim: z.array(z.enum(DAYS)).default([]),
          })
          .default({ sport: [], swim: [] }),
      }),
    )
    .max(6),
  exceptions: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        child: z.string().max(40).optional(),
        note: z.string().max(200),
        noLessons: z.boolean().optional(),
        noClubs: z.boolean().optional(),
      }),
    )
    .max(200)
    .default([]),
});
export type Kids = z.infer<typeof kidsSchema>;
export const EMPTY_KIDS: Kids = { children: [], exceptions: [] };

export const dayOf = (k: string): Day => DAYS[weekday(k)] ?? "mon";

const SPORT =
  /(физкульт|физ-ра|физра|спорт|футбол|баскет|гимнаст|атлет|мма|mma|educació física|ed\. física)/i;
const SWIM = /(плаван|бассейн|natació|piscina)/i;

export type ChildDay = {
  name: string;
  school: { start: string; end: string } | null;
  lessons: { title: string; start?: string | undefined; end?: string | undefined }[];
  clubs: { title: string; start?: string | undefined; end?: string | undefined }[];
  sport: boolean;
  swim: boolean;
  notes: string[];
  holiday: string | null;
};

const byTime = (a: { start?: string | undefined }, b: { start?: string | undefined }) =>
  (a.start ?? "99").localeCompare(b.start ?? "99");

/** What each child has on a given date. holiday = title of a school break covering the date (lessons hidden, clubs kept). */
export function childrenOn(kids: Kids, date: string, holiday: string | null): ChildDay[] {
  const d = dayOf(date);
  return kids.children.map((c) => {
    const ex = kids.exceptions.filter((e) => e.date === date && (!e.child || e.child === c.name));
    const noLessons = !!holiday || ex.some((e) => e.noLessons);
    const lessons = noLessons ? [] : [...(c.lessons[d] ?? [])];
    const clubs = ex.some((e) => e.noClubs) ? [] : c.clubs.filter((x) => x.day === d).sort(byTime);
    const all = [...lessons, ...clubs].map((x) => x.title).join(" ");
    return {
      name: c.name,
      lessons,
      clubs,
      holiday,
      school: lessons.length && !["sat", "sun"].includes(d) ? c.school : null,
      // Manual kit days belong to school lessons, so a cancelled school day drops them; remaining sport/swim items still count.
      sport: (!noLessons && c.kit.sport.includes(d)) || SPORT.test(all),
      swim: (!noLessons && c.kit.swim.includes(d)) || SWIM.test(all),
      notes: ex.map((e) => e.note).filter(Boolean),
    };
  });
}

const isMathClub = (title: string) => /математ/i.test(title);
const isLauraEnglish = (title: string) => /английск/i.test(title);

function clubsSignature(
  clubs: { day: Day; title: string; start?: string | undefined; end?: string | undefined }[],
) {
  return JSON.stringify(
    [...clubs]
      .map((c) => ({ day: c.day, start: c.start ?? "", end: c.end ?? "", title: c.title.trim() }))
      .sort((a, b) => `${a.day}|${a.start}|${a.title}`.localeCompare(`${b.day}|${b.start}|${b.title}`)),
  );
}

/**
 * Weekly Laura clubs live in the kids doc (one row per weekday) — not as repeated calendar events.
 * Fixes times and removes duplicate math / English club rows for Лаура.
 */
export function ensureLauraSchedule(kids: Kids): { kids: Kids; changed: boolean } {
  const idx = kids.children.findIndex((c) => /^лаур/i.test(c.name.trim()));
  if (idx < 0) return { kids, changed: false };
  const child = kids.children[idx]!;
  const wanted = [
    { day: "tue" as const, start: "18:00", title: "Математика" },
    { day: "wed" as const, start: "18:30", title: "Английский с Валерией" },
  ];
  const others = child.clubs.filter((c) => !isMathClub(c.title) && !isLauraEnglish(c.title));
  const nextClubs = [...others, ...wanted];
  if (clubsSignature(child.clubs) === clubsSignature(nextClubs)) return { kids, changed: false };
  const children = kids.children.map((c, i) => (i === idx ? { ...c, clubs: nextClubs } : c));
  return { kids: { ...kids, children }, changed: true };
}

export const KIDS_EXAMPLE = `{
  "children": [
    {
      "name": "Альберт",
      "lessons": {
        "mon": [{ "start": "09:00", "end": "09:45", "title": "Математика" }],
        "wed": [{ "start": "09:00", "end": "09:45", "title": "Физкультура" }]
      },
      "clubs": [{ "day": "wed", "start": "18:00", "title": "Английский" }],
      "kit": { "sport": ["wed"], "swim": [] }
    },
    {
      "name": "Лаура",
      "lessons": { "tue": [{ "start": "09:00", "title": "Чтение" }] },
      "clubs": [
        { "day": "tue", "start": "18:00", "title": "Математика" },
        { "day": "wed", "start": "18:30", "title": "Английский с Валерией" },
        { "day": "thu", "start": "17:30", "end": "18:30", "title": "Плавание" }
      ],
      "kit": { "sport": [], "swim": ["thu"] }
    }
  ],
  "exceptions": [{ "date": "2026-12-08", "note": "Праздник, уроков нет", "noLessons": true }]
}`;

/** JSON Schema of the import format, generated from kidsSchema so they never drift. */
export const kidsJsonSchema = () =>
  JSON.stringify(z.toJSONSchema(kidsSchema, { io: "input" }), null, 2);
