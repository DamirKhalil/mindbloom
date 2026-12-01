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
  Home,
  Plane,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { formatShort } from "@/lib/dates";
import { eventKind, KIND_LABEL, type DayEvent, type EventKind } from "@/lib/event-kind";
import { upsert, type Task } from "@/lib/store";
import { cn } from "@/lib/utils";
import { TaskHero } from "./task-heroes";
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

function timeLabel(task: Task, today: string) {
  if (task.start && task.end) return `${task.start} — ${task.end}`;
  if (task.start) return task.start;
  const fromTitle = task.title.match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
  if (fromTitle) return `${fromTitle[1]} — ${fromTitle[2]}`;
  const one = task.title.match(/\b(\d{1,2}:\d{2})\b/);
  if (one) return one[1];
  if (task.due && task.due < today && !task.done) return "просрочено";
  if (task.due === today) return "сегодня";
  if (task.due) return `до ${formatShort(task.due)}`;
  return "без срока";
}

function cleanTitle(task: Task) {
  return task.title.replace(/^\s*\d{1,2}:\d{2}(?:\s*[–—-]\s*\d{1,2}:\d{2})?\s*/u, "").trim() || task.title;
}

function buildBuckets(tasks: Task[], day: string, today: string): KindBucket[] {
  const filtered = tasks.filter((t) => {
    if (t.due) return t.due === day || (day === today && !t.done && t.due < today);
    return day === today;
  });
  const map = new Map<EventKind, Task[]>();
  for (const task of filtered) {
    const kind = eventKind([task.title, task.place].filter(Boolean).join(" "));
    const list = map.get(kind) ?? [];
    list.push(task);
    map.set(kind, list);
  }
  return KIND_ORDER.filter((k) => map.has(k)).map((kind) => {
    const group = (map.get(kind) ?? []).slice().sort((a, b) => {
      if (Number(a.done) !== Number(b.done)) return Number(a.done) - Number(b.done);
      return (a.start ?? "99:99").localeCompare(b.start ?? "99:99");
    });
    const done = group.filter((t) => t.done).length;
    const total = group.length;
    return { kind, tasks: group, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  });
}

function TaskRow({ task, kind, today }: { task: Task; kind: EventKind; today: string }) {
  const { open } = useQuickAdd();
  const overdue = !task.done && !!task.due && task.due < today;
  const cbId = `kind-task-${task.id}`;
  const SubIcon = kind === "family" ? Home : Building2;
  const subtitle = task.place?.trim() || `${KIND_LABEL[kind]}${task.due ? ` · до ${formatShort(task.due)}` : ""}`;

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
          {task.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
        </span>
      </label>

      <div className="kind-row-copy min-w-0">
        <span className={cn("kind-time-pill", overdue && "kind-time-pill-alert")}>
          <CalendarDays className="kind-time-ico" aria-hidden="true" />
          {timeLabel(task, today)}
        </span>
        <p className={cn("kind-row-title", task.done && "kind-row-title-done")}>{cleanTitle(task)}</p>
        <p className="kind-row-sub">
          <SubIcon className="kind-sub-ico" aria-hidden="true" />
          <span>{subtitle}</span>
        </p>
      </div>

      <div className="kind-row-side">
        {task.remind && !task.done ? (
          <span className="kind-bell" title="Напоминание" aria-label="Напоминание">
            <Bell className="h-4 w-4" fill="currentColor" />
          </span>
        ) : null}
        {!task.demo && (
          <button
            type="button"
            className="kind-row-edit"
            aria-label={`Изменить «${cleanTitle(task)}»`}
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
      <button type="button" className="kind-group-head" aria-expanded={open} onClick={() => onOpenChange(!open)}>
        <span className="kind-group-icon" aria-hidden="true">
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.25} />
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

      {open ? (
        <div className="kind-group-body">
          <ul className="kind-rows">
            {bucket.tasks.map((task) => (
              <TaskRow key={task.id} task={task} kind={bucket.kind} today={today} />
            ))}
          </ul>
          <div className="kind-group-art" aria-hidden="true">
            <TaskHero kind={bucket.kind} />
          </div>
        </div>
      ) : null}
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
        <span className="kind-spark kind-spark-d" />
        <CalendarDays className="kind-done-icon" strokeWidth={2} />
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
