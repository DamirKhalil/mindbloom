import { useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Coffee,
  GraduationCap,
  Heart,
  Home,
  Pencil,
  PersonStanding,
  Plane,
  Plus,
  Stethoscope,
  Users,
  Volleyball,
} from "lucide-react";
import { upsert, type CalEvent, type Task } from "@/lib/store";
import { formatShort } from "@/lib/dates";
import {
  groupTasksByCategory,
  taskSubtitle,
  taskTimeRange,
  tasksCountLabel,
  type CategoryTheme,
  type TaskCategoryId,
} from "@/lib/task-category";
import { cn } from "@/lib/utils";
import { EventArt } from "./event-art";
import { useQuickAdd } from "./quick-add";
import { DemoBadge } from "./ui";

const ICONS: Record<TaskCategoryId, typeof GraduationCap> = {
  study: GraduationCap,
  sport: Volleyball,
  family: Heart,
  meeting: Users,
  health: Stethoscope,
  trip: Plane,
  other: CalendarDays,
};

function CareActions({ onAdd }: { onAdd: (title: string) => void }) {
  const items = [
    { title: "Почитать", icon: BookOpen, tone: "care-read" },
    { title: "Йога 15 мин", icon: PersonStanding, tone: "care-yoga" },
    { title: "Перерыв", icon: Coffee, tone: "care-break" },
  ] as const;
  return (
    <div className="task-care" data-testid="task-care">
      <div className="task-care-art" aria-hidden="true">
        <span className="task-care-spark" />
        <CalendarDays className="h-9 w-9" />
        <Check className="task-care-check h-4 w-4" />
      </div>
      <p className="task-care-title">Больше задач на сегодня нет! 🎉</p>
      <p className="task-care-text">Отличная работа! Может, уделить время себе?</p>
      <div className="task-care-actions">
        {items.map(({ title, icon: Icon, tone }) => (
          <button key={title} type="button" className={cn("task-care-btn", tone)} onClick={() => onAdd(title)}>
            <Icon className="h-4 w-4" aria-hidden="true" />
            {title}
          </button>
        ))}
      </div>
    </div>
  );
}

function CategoryHeader({
  theme,
  total,
  percent,
  open,
  onToggle,
}: {
  theme: CategoryTheme;
  total: number;
  percent: number;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = ICONS[theme.id];
  return (
    <button
      type="button"
      className="task-cat-head"
      aria-expanded={open}
      onClick={onToggle}
      data-testid={`task-cat-${theme.id}`}
    >
      <span className="task-cat-icon" style={{ background: theme.accent }} aria-hidden="true">
        <Icon className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
      </span>
      <span className="task-cat-titleblock">
        <span className="task-cat-title">{theme.label}</span>
        <span className="task-cat-count">{tasksCountLabel(total)}</span>
      </span>
      <span className="task-cat-progress" aria-hidden="true">
        <span className="task-cat-track" style={{ background: theme.track }}>
          <span className="task-cat-fill mb-bar" style={{ width: `${percent}%`, background: theme.accent }} />
        </span>
        <span className="task-cat-pct">{percent}%</span>
      </span>
      <ChevronDown className={cn("task-cat-chevron", open && "rotate-180")} aria-hidden="true" />
    </button>
  );
}

function TaskRow({
  task,
  today,
  events,
}: {
  task: Task;
  today: string;
  events: CalEvent[];
}) {
  const { open } = useQuickAdd();
  const cbId = `task-board-${task.id}`;
  const time = taskTimeRange(task, events);
  const dueLabel = task.due
    ? task.due === today
      ? time ?? "сегодня"
      : time ?? formatShort(task.due)
    : "без срока";
  const sub = taskSubtitle(task.title);
  const remind = !task.done && !!task.due && task.due <= today;

  return (
    <div className="task-row" data-testid="task-row" data-done={task.done}>
      <input
        id={cbId}
        type="checkbox"
        className="mb-check"
        checked={task.done}
        disabled={task.demo}
        onChange={(e) => upsert("tasks", { ...task, done: e.target.checked })}
      />
      <div className="task-row-main min-w-0">
        <div className="task-row-topline">
          <span className="task-time-pill">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {dueLabel}
          </span>
          {task.demo && <DemoBadge />}
        </div>
        <label htmlFor={cbId} className="task-row-label cursor-pointer">
          <span className={cn("task-row-title", task.done && "line-through text-muted-foreground")}>{task.title}</span>
          {sub && (
            <span className="task-row-sub">
              {/дома/i.test(sub) ? <Home className="h-3.5 w-3.5" aria-hidden="true" /> : <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
              {sub}
            </span>
          )}
        </label>
      </div>
      <div className="task-row-actions">
        {remind && (
          <span className="task-bell" title="На сегодня" aria-label="На сегодня">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        {!task.demo && (
          <button
            type="button"
            className="mb-btn mb-icon-btn mb-btn-sm h-10 min-h-10 w-10 min-w-10 rounded-full bg-transparent"
            aria-label={`Изменить задачу «${task.title}»`}
            onClick={() => open({ kind: "task", id: task.id })}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function TaskBoard({
  tasks,
  today,
  events = [],
  emptyTitle = "Дел пока нет",
  showCareWhenClear = true,
}: {
  tasks: Task[];
  today: string;
  events?: CalEvent[];
  emptyTitle?: string;
  showCareWhenClear?: boolean;
}) {
  const { open } = useQuickAdd();
  const groups = groupTasksByCategory(tasks);
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const isOpen = (id: string, fallback: boolean) => openMap[id] ?? fallback;
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);

  if (!tasks.length) {
    return (
      <div className="rounded-[28px] border border-dashed border-line bg-card p-8 text-center">
        <p className="text-[22px] font-extrabold">{emptyTitle}</p>
        <button type="button" className="mb-btn mb-btn-primary mt-4" onClick={() => open({ kind: "task" })}>
          <Plus className="h-5 w-5" aria-hidden="true" /> Добавить дело
        </button>
      </div>
    );
  }

  return (
    <div className="task-board grid gap-4" data-testid="task-board">
      {groups.map((g) => {
        const open = isOpen(g.theme.id, g.done < g.total);
        return (
          <section
            key={g.theme.id}
            className="task-cat mb-card-enter"
            style={{ background: g.theme.panel }}
            aria-label={g.theme.label}
          >
            <CategoryHeader
              theme={g.theme}
              total={g.total}
              percent={g.percent}
              open={open}
              onToggle={() => setOpenMap((m) => ({ ...m, [g.theme.id]: !open }))}
            />
            {open && (
              <div className="task-cat-body">
                <div className="task-cat-list">
                  {g.tasks.map((t) => (
                    <TaskRow key={t.id} task={t} today={today} events={events} />
                  ))}
                </div>
                <div className="task-cat-art" aria-hidden="true">
                  <EventArt kind={g.theme.id} />
                </div>
              </div>
            )}
          </section>
        );
      })}
      {showCareWhenClear && allDone && (
        <CareActions onAdd={(title) => open({ kind: "task", title, due: today })} />
      )}
    </div>
  );
}
