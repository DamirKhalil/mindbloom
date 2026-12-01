// Category boards for the Tasks screen: kind from title, progress, subtitles, Russian plurals.
import type { CalEvent, Task } from "@/lib/store";
import { eventKind, KIND_LABEL, type EventKind } from "@/lib/event-kind";

export type TaskCategoryId = EventKind;

export type CategoryTheme = {
  id: TaskCategoryId;
  label: string;
  /** Soft panel background */
  panel: string;
  /** Icon circle / progress fill */
  accent: string;
  /** Progress track */
  track: string;
};

/** Display order matches the approved mockup first, then the rest. */
export const CATEGORY_ORDER: TaskCategoryId[] = [
  "study",
  "sport",
  "family",
  "meeting",
  "health",
  "trip",
  "other",
];

export const CATEGORY_THEME: Record<TaskCategoryId, CategoryTheme> = {
  study: {
    id: "study",
    label: KIND_LABEL.study,
    panel: "color-mix(in oklab, var(--lilac) 55%, white)",
    accent: "oklch(0.62 0.18 300)",
    track: "color-mix(in oklab, var(--lilac) 35%, white)",
  },
  sport: {
    id: "sport",
    label: KIND_LABEL.sport,
    panel: "color-mix(in oklab, var(--chartreuse) 42%, white)",
    accent: "oklch(0.72 0.19 135)",
    track: "color-mix(in oklab, var(--chartreuse) 28%, white)",
  },
  family: {
    id: "family",
    label: KIND_LABEL.family,
    panel: "color-mix(in oklab, var(--apricot) 38%, white)",
    accent: "oklch(0.72 0.14 55)",
    track: "color-mix(in oklab, var(--apricot) 26%, white)",
  },
  meeting: {
    id: "meeting",
    label: KIND_LABEL.meeting,
    panel: "color-mix(in oklab, var(--rose) 45%, white)",
    accent: "oklch(0.62 0.14 20)",
    track: "color-mix(in oklab, var(--rose) 28%, white)",
  },
  health: {
    id: "health",
    label: KIND_LABEL.health,
    panel: "color-mix(in oklab, var(--skyblue) 40%, white)",
    accent: "oklch(0.62 0.12 230)",
    track: "color-mix(in oklab, var(--skyblue) 26%, white)",
  },
  trip: {
    id: "trip",
    label: KIND_LABEL.trip,
    panel: "color-mix(in oklab, var(--skyblue) 48%, white)",
    accent: "oklch(0.58 0.12 240)",
    track: "color-mix(in oklab, var(--skyblue) 28%, white)",
  },
  other: {
    id: "other",
    label: "Другое",
    panel: "color-mix(in oklab, var(--paper) 80%, white)",
    accent: "var(--plum)",
    track: "var(--line)",
  },
};

export function taskCategory(title: string): TaskCategoryId {
  return eventKind(title);
}

export function tasksCountLabel(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} задача`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} задачи`;
  return `${n} задач`;
}

/** Pull a short place / person line from the title for the mockup subtitle. */
export function taskSubtitle(title: string): string | null {
  const t = title.trim();
  const afterDash = t.split(/[—–•·|]/).map((s) => s.trim()).filter(Boolean);
  if (afterDash.length >= 2) {
    const tail = afterDash.slice(1).join(" · ");
    if (tail.length >= 2 && tail.length <= 48) return tail;
  }
  if (/\b(дома|школ|басс|сад|офис|клиник)/i.test(t)) {
    if (/дома/i.test(t)) return "Дома";
    if (/школ/i.test(t)) return "Школа";
    if (/басс|плаван|swimming/i.test(t)) return "Бассейн";
    if (/сад/i.test(t)) return "Сад";
    if (/офис/i.test(t)) return "Офис";
    if (/клиник|врач|стомат/i.test(t)) return "Клиника";
  }
  const who = t.match(/\b(Альберт|Лаура|Елена|Дамир)\b/i);
  if (who?.[1]) {
    if (/школ/i.test(t)) return `Школа · ${who[1]}`;
    return who[1];
  }
  return null;
}

/** Prefer a same-day calendar event with a similar title for the time pill. */
export function taskTimeRange(
  task: Task,
  events: Pick<CalEvent, "title" | "date" | "start" | "end">[],
): string | null {
  if (!task.due) return null;
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const title = norm(task.title);
  const sameDay = events.filter((e) => e.date === task.due && e.start);
  const hit =
    sameDay.find((e) => norm(e.title) === title) ||
    sameDay.find((e) => title.includes(norm(e.title)) || norm(e.title).includes(title));
  if (hit?.start) return hit.end ? `${hit.start} – ${hit.end}` : hit.start;
  return null;
}

export type CategoryGroup = {
  theme: CategoryTheme;
  tasks: Task[];
  done: number;
  total: number;
  percent: number;
};

export function groupTasksByCategory(tasks: Task[]): CategoryGroup[] {
  const buckets = new Map<TaskCategoryId, Task[]>();
  for (const t of tasks) {
    const id = taskCategory(t.title);
    const list = buckets.get(id) ?? [];
    list.push(t);
    buckets.set(id, list);
  }
  return CATEGORY_ORDER.filter((id) => buckets.has(id)).map((id) => {
    const list = buckets.get(id)!;
    const done = list.filter((t) => t.done).length;
    const total = list.length;
    return {
      theme: CATEGORY_THEME[id],
      tasks: list,
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
    };
  });
}
