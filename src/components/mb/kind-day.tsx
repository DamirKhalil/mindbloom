import { useMemo, useState } from "react";
import {
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Coffee,
  Dumbbell,
  Flower2,
  GraduationCap,
  Heart,
  Plane,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { formatShort } from "@/lib/dates";
import { eventKind, KIND_LABEL, type DayEvent, type EventKind } from "@/lib/event-kind";
import { upsert, type Task } from "@/lib/store";
import { cn } from "@/lib/utils";
import { EventArt } from "./event-art";
import { useQuickAdd } from "./quick-add";

const KIND_ORDER: EventKind[] = ["study", "meeting", "sport", "family", "health", "trip", "other"];

const KIND_ICON: Record<EventKind, typeof GraduationCap> = {
  study: GraduationCap,
  meeting: Briefcase,
  sport: Dumbbell,
  family: Heart,
  health: Stethoscope,
  trip: Plane,
  other: Flower2,
};

type KindBucket = {
  kind: EventKind;
  tasks: Task[];
  done: number;
  total: number;
  pct: number;
};

function pluralTasks(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} задача`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} задачи`;
  return `${n} задач`;
}

/** Pull a time range from the title when present, e.g. "16:00–16:30 Встреча". */
function titleTimes(title: string): { start?: string; end?: string; label: string } {
  const m = title.match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
  if (m) return { start: m[1], end: m[2], label: `${m[1]} — ${m[2]}` };
  const one = title.match(/\b(\d{1,2}:\d{2})\b/);
  if (one) return { start: one[1], label: one[1] };
  return { label: "" };
}

function buildBuckets(tasks: Task[], day: string, today: string): KindBucket[] {
  const filtered = tasks.filter((t) => {
    if (t.due) return t.due === day || (day === today && !t.done && t.due < today);
    return day === today;
  });
  const map = new Map<EventKind, Task[]>();
  for (const task of filtered) {
    const kind = eventKind(task.title);
    const list = map.get(kind) ?? [];
    list.push(task);
    map.set(kind, list);
  }
  return KIND_ORDER.filter((k) => map.has(k)).map((kind) => {
    const group = (map.get(kind) ?? []).slice().sort((a, b) => Number(a.done) - Number(b.done));
    const done = group.filter((t) => t.done).length;
    const total = group.length;
    return { kind, tasks: group, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  });
}

function TaskRow({ task, kind, today }: { task: Task; kind: EventKind; today: string }) {
  const { open } = useQuickAdd();
  const overdue = !task.done && !!task.due && task.due < today;
  const cbId = `kind-task-${task.id}`;
  const times = titleTimes(task.title);
  const timeLabel = times.label
    ? times.label
    : overdue
      ? "просрочено"
      : task.due === today
        ? "сегодня"
        : task.due
          ? `до ${formatShort(task.due)}`
          : "без срока";

  return (
    <li className={cn("kind-row", task.done && "kind-row-done")} data-testid="kind-row-task">
      <label htmlFor={cbId} className="kind-check-wrap">
        <input
          id={cbId}
          type="checkbox"
          className="sr-only"
          checked={task.done}
          disabled={task.demo}
          onChange={(e) => upsert("tasks", { ...task, done: e.target.checked })}
        />
        <span className={cn("kind-check-face", task.done && "kind-check-face-on")} aria-hidden="true">
          {task.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
      </label>

      <div className="kind-row-copy min-w-0">
        <span className={cn("kind-time-pill", overdue && "kind-time-pill-alert")}>
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {timeLabel}
        </span>
        <p className={cn("kind-row-title", task.done && "kind-row-title-done")}>{task.title}</p>
        <p className="kind-row-sub">
          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {KIND_LABEL[kind]}
            {task.due ? ` · до ${formatShort(task.due)}` : ""}
          </span>
        </p>
      </div>

      <div className="kind-row-side">
        {!task.done && task.due === today && (
          <span className="kind-bell" title="На сегодня" aria-hidden="true">
            <Bell className="h-4 w-4" />
          </span>
        )}
        {!task.demo && (
          <button
            type="button"
            className="kind-row-edit"
            aria-label={`Изменить «${task.title}»`}
            onClick={() => open({ kind: "task", id: task.id })}
          >
            Правка
          </button>
        )}
      </div>
    </li>
  );
}

function KindGroup({
  bucket,
  index,
  open,
  onOpenChange,
  today,
}: {
  bucket: KindBucket;
  index: number;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  today: string;
}) {
  const Icon = KIND_ICON[bucket.kind];
  return (
    <section
      className={cn("kind-group mb-card-enter", `kind-group-${bucket.kind}`)}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      data-testid="kind-group"
      data-kind={bucket.kind}
      data-state={open ? "open" : "closed"}
    >
      <button
        type="button"
        className="kind-group-head"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
      >
        <span className="kind-group-icon" aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>
        <span className="kind-group-copy min-w-0">
          <span className="kind-group-title">
            {KIND_LABEL[bucket.kind]}
            <span className="kind-group-count">{pluralTasks(bucket.total)}</span>
          </span>
          <span className="kind-progress-row">
            <span className="kind-progress" aria-hidden="true">
              <span className="kind-progress-bar" style={{ width: `${bucket.pct}%` }} />
            </span>
            <span className="kind-group-pct">{bucket.pct}%</span>
          </span>
        </span>
        <ChevronDown className={cn("kind-chevron", open && "kind-chevron-open")} aria-hidden="true" />
      </button>

      {open && (
        <div className="kind-group-body">
          <ul className="kind-rows">
            {bucket.tasks.map((task) => (
              <TaskRow key={task.id} task={task} kind={bucket.kind} today={today} />
            ))}
          </ul>
          <div className="kind-group-art" aria-hidden="true">
            <EventArt kind={bucket.kind} />
          </div>
        </div>
      )}
    </section>
  );
}

const CARE = [
  { label: "Почитать", icon: BookOpen, hint: "Почитать 20 минут", tone: "read" },
  { label: "Йога 15 мин", icon: Dumbbell, hint: "Йога 15 минут", tone: "yoga" },
  { label: "Перерыв", icon: Coffee, hint: "Короткий перерыв", tone: "break" },
] as const;

function DonePanel({ onCare }: { onCare: (title: string) => void }) {
  return (
    <div className="kind-done mb-card-enter" data-testid="kind-done">
      <div className="kind-done-icon-wrap" aria-hidden="true">
        <span className="kind-spark kind-spark-a" />
        <span className="kind-spark kind-spark-b" />
        <span className="kind-spark kind-spark-c" />
        <CalendarDays className="kind-done-icon" />
        <span className="kind-done-check">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
      </div>
      <p className="kind-done-title">Больше задач на сегодня нет!</p>
      <p className="kind-done-text">Отличная работа! Может, уделить время себе?</p>
      <div className="kind-care">
        {CARE.map(({ label, icon: Icon, hint, tone }) => (
          <button
            key={label}
            type="button"
            className={cn("kind-care-btn", `kind-care-${tone}`)}
            onClick={() => onCare(hint)}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function KindDayBoard({
  events: _events = [],
  tasks,
  day,
  today,
  className,
}: {
  events?: DayEvent[];
  tasks: Task[];
  day: string;
  today: string;
  className?: string;
}) {
  const { open } = useQuickAdd();
  const buckets = useMemo(() => buildBuckets(tasks, day, today), [tasks, day, today]);
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const allDone = buckets.length > 0 && buckets.every((b) => b.pct === 100);
  const empty = buckets.length === 0;

  return (
    <div className={cn("kind-day", className)} data-testid="kind-day">
      {empty ? (
        <div className="kind-empty">
          <p className="kind-empty-title">Пока тихо</p>
          <p className="kind-empty-text">Добавьте дело — оно попадёт в свой раздел.</p>
          <button type="button" className="mb-btn mb-btn-primary" onClick={() => open({ kind: "task" })}>
            Новая задача
          </button>
        </div>
      ) : (
        buckets.map((bucket, index) => (
          <KindGroup
            key={bucket.kind}
            bucket={bucket}
            index={index}
            open={openMap[bucket.kind] ?? true}
            onOpenChange={(next) => setOpenMap((m) => ({ ...m, [bucket.kind]: next }))}
            today={today}
          />
        ))
      )}
      {(allDone || empty) && (
        <DonePanel
          onCare={(title) => {
            void upsert("tasks", {
              id: crypto.randomUUID(),
              title,
              done: false,
              due: today,
              createdAt: Date.now(),
            });
            toast.success("Добавила в дела", { description: title });
          }}
        />
      )}
    </div>
  );
}
