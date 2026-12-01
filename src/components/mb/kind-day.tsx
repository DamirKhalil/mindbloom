import { useMemo, useState } from "react";
import {
  BookOpen,
  Briefcase,
  CalendarCheck2,
  ChevronDown,
  Coffee,
  Dumbbell,
  GraduationCap,
  Heart,
  Plane,
  Stethoscope,
  Flower2,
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

type AgendaEvent = { type: "event"; key: string; kind: EventKind; event: DayEvent };
type AgendaTask = { type: "task"; key: string; kind: EventKind; task: Task };
type AgendaItem = AgendaEvent | AgendaTask;

type KindBucket = {
  kind: EventKind;
  items: AgendaItem[];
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

function eventDone(e: DayEvent, nowHm: string, day: string, today: string) {
  if (day < today) return true;
  if (day > today) return false;
  if (!e.start) return false;
  const end = e.end ?? e.start;
  return end < nowHm;
}

function buildBuckets(
  events: DayEvent[],
  tasks: Task[],
  day: string,
  today: string,
  nowHm: string,
): KindBucket[] {
  const items: AgendaItem[] = [
    ...events.map((event) => ({
      type: "event" as const,
      key: `e:${event.key}`,
      kind: eventKind(event.title),
      event,
    })),
    ...tasks
      .filter((t) => {
        if (t.due) return t.due === day || (day === today && !t.done && t.due < today);
        return day === today;
      })
      .map((task) => ({
        type: "task" as const,
        key: `t:${task.id}`,
        kind: eventKind(task.title),
        task,
      })),
  ];

  const map = new Map<EventKind, AgendaItem[]>();
  for (const item of items) {
    const list = map.get(item.kind) ?? [];
    list.push(item);
    map.set(item.kind, list);
  }

  return KIND_ORDER.filter((k) => map.has(k)).map((kind) => {
    const group = map.get(kind)!;
    group.sort((a, b) => {
      const aDone = a.type === "task" ? Number(a.task.done) : Number(eventDone(a.event, nowHm, day, today));
      const bDone = b.type === "task" ? Number(b.task.done) : Number(eventDone(b.event, nowHm, day, today));
      if (aDone !== bDone) return aDone - bDone;
      const aTime = a.type === "event" ? a.event.start ?? "99:99" : "88:88";
      const bTime = b.type === "event" ? b.event.start ?? "99:99" : "88:88";
      return aTime.localeCompare(bTime);
    });
    let done = 0;
    for (const item of group) {
      if (item.type === "task" ? item.task.done : eventDone(item.event, nowHm, day, today)) done += 1;
    }
    const total = group.length;
    return { kind, items: group, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  });
}

function TimePill({ start, end }: { start?: string; end?: string }) {
  if (!start) return <span className="kind-time-pill kind-time-pill-soft">Весь день</span>;
  return (
    <span className="kind-time-pill">
      {start}
      {end ? ` – ${end}` : ""}
    </span>
  );
}

function KindRow({ item, day, today, nowHm }: { item: AgendaItem; day: string; today: string; nowHm: string }) {
  const { open } = useQuickAdd();

  if (item.type === "task") {
    const t = item.task;
    const overdue = !t.done && !!t.due && t.due < today;
    const cbId = `kind-task-${t.id}`;
    return (
      <li className={cn("kind-row", t.done && "kind-row-done")} data-testid="kind-row-task">
        <input
          id={cbId}
          type="checkbox"
          className="mb-check kind-check"
          checked={t.done}
          disabled={t.demo}
          onChange={(e) => upsert("tasks", { ...t, done: e.target.checked })}
        />
        <label htmlFor={cbId} className="kind-row-copy min-w-0 cursor-pointer">
          <span className={cn("kind-time-pill", overdue ? "kind-time-pill-alert" : "kind-time-pill-soft")}>
            {overdue ? "просрочено" : t.due === today ? "сегодня" : t.due ? "в плане" : "без срока"}
          </span>
          <span className={cn("kind-row-title", t.done && "line-through")}>{t.title}</span>
          <span className="kind-row-sub">
            {KIND_LABEL[item.kind]}
            {t.due ? ` · до ${formatShort(t.due)}` : ""}
          </span>
        </label>
        {!t.demo && (
          <button
            type="button"
            className="kind-row-edit"
            aria-label={`Изменить «${t.title}»`}
            onClick={() => open({ kind: "task", id: t.id })}
          >
            Правка
          </button>
        )}
      </li>
    );
  }

  const e = item.event;
  const done = eventDone(e, nowHm, day, today);
  return (
    <li className={cn("kind-row", done && "kind-row-done")} data-testid="kind-row-event">
      <span className={cn("kind-dot", done && "kind-dot-done")} aria-hidden="true" />
      <div className="kind-row-copy min-w-0">
        <TimePill start={e.start} end={e.end} />
        <p className="kind-row-title">{e.title}</p>
        <p className="kind-row-sub">
          {[e.place, e.account ? `Google · ${e.account}` : null].filter(Boolean).join(" · ") || KIND_LABEL[item.kind]}
        </p>
      </div>
      {e.source === "local" && e.localId && (
        <button
          type="button"
          className="kind-row-edit"
          aria-label={`Изменить «${e.title}»`}
          onClick={() => open({ kind: "event", id: e.localId })}
        >
          Правка
        </button>
      )}
    </li>
  );
}

function KindGroup({
  bucket,
  index,
  open,
  onOpenChange,
  day,
  today,
  nowHm,
}: {
  bucket: KindBucket;
  index: number;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  day: string;
  today: string;
  nowHm: string;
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
          <span className="kind-progress" aria-hidden="true">
            <span className="kind-progress-bar" style={{ width: `${bucket.pct}%` }} />
          </span>
        </span>
        <span className="kind-group-pct">{bucket.pct}%</span>
        <ChevronDown className={cn("kind-chevron", open && "kind-chevron-open")} aria-hidden="true" />
      </button>

      <div className="kind-group-body" hidden={!open}>
        <div className="kind-group-main">
          <ul className="kind-rows">
            {bucket.items.map((item) => (
              <KindRow key={item.key} item={item} day={day} today={today} nowHm={nowHm} />
            ))}
          </ul>
        </div>
        <div className="kind-group-art" aria-hidden="true">
          <EventArt kind={bucket.kind} />
        </div>
      </div>
    </section>
  );
}

const CARE = [
  { label: "Почитать", icon: BookOpen, hint: "Почитать 20 минут" },
  { label: "Йога 15 мин", icon: Dumbbell, hint: "Йога 15 минут" },
  { label: "Перерыв", icon: Coffee, hint: "Короткий перерыв" },
] as const;

function DonePanel({ onCare }: { onCare: (title: string) => void }) {
  return (
    <div className="kind-done mb-card-enter" data-testid="kind-done">
      <CalendarCheck2 className="kind-done-icon" aria-hidden="true" />
      <p className="kind-done-title">На сегодня всё закрыто</p>
      <p className="kind-done-text">Отличная работа. Можно уделить время себе.</p>
      <div className="kind-care">
        {CARE.map(({ label, icon: Icon, hint }) => (
          <button key={label} type="button" className="kind-care-btn" onClick={() => onCare(hint)}>
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function KindDayBoard({
  events,
  tasks,
  day,
  today,
  className,
}: {
  events: DayEvent[];
  tasks: Task[];
  day: string;
  today: string;
  className?: string;
}) {
  const { open } = useQuickAdd();
  const nowHm = useMemo(
    () =>
      new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Europe/Madrid",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date()),
    [],
  );
  const buckets = useMemo(
    () => buildBuckets(events, tasks, day, today, nowHm),
    [events, tasks, day, today, nowHm],
  );
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const allDone = buckets.length > 0 && buckets.every((b) => b.pct === 100);
  const empty = buckets.length === 0;

  return (
    <div className={cn("kind-day", className)} data-testid="kind-day">
      {empty ? (
        <div className="kind-empty">
          <p className="kind-empty-title">Пока тихо</p>
          <p className="kind-empty-text">Добавьте событие или дело — они разойдутся по разделам.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="mb-btn mb-btn-primary" onClick={() => open({ kind: "event", date: day })}>
              Событие
            </button>
            <button type="button" className="mb-btn" onClick={() => open({ kind: "task" })}>
              Дело
            </button>
          </div>
        </div>
      ) : (
        buckets.map((bucket, index) => (
          <KindGroup
            key={bucket.kind}
            bucket={bucket}
            index={index}
            open={openMap[bucket.kind] ?? true}
            onOpenChange={(next) => setOpenMap((m) => ({ ...m, [bucket.kind]: next }))}
            day={day}
            today={today}
            nowHm={nowHm}
          />
        ))
      )}
      {allDone && (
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
