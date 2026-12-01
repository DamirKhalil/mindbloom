import { Pencil } from "lucide-react";
import { upsert, type Task } from "@/lib/store";
import { formatShort } from "@/lib/dates";
import { eventKind, KIND_BG, KIND_LABEL } from "@/lib/event-kind";
import { cn } from "@/lib/utils";
import { EventArt } from "./event-art";
import { useQuickAdd } from "./quick-add";
import { DemoBadge } from "./ui";

export function TaskCard({ task, today, index = 0 }: { task: Task; today: string; index?: number }) {
  const { open } = useQuickAdd();
  const overdue = !task.done && !!task.due && task.due < today;
  const dueToday = !task.done && task.due === today;
  const kind = eventKind(task.title);
  const cbId = `task-card-${task.id}`;

  return (
    <article
      className={cn(
        "event-card mb-card-enter relative isolate self-start text-ink",
        task.done ? "event-card-quiet event-card-accent-other opacity-80" : KIND_BG[kind],
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      data-testid="task-card"
      data-done={task.done}
    >
      <div className="event-card-header">
        <div className="event-card-meta">
          <span className="event-card-category">{KIND_LABEL[kind]}</span>
          {task.due ? (
            <time dateTime={task.due} className={overdue ? "font-bold text-destructive" : undefined}>
              {overdue ? "просрочено · " : dueToday ? "сегодня · " : "до "}
              {formatShort(task.due)}
            </time>
          ) : (
            <span>без срока</span>
          )}
          {task.demo && <DemoBadge />}
        </div>
        {!task.demo && (
          <button
            type="button"
            className="event-card-edit mb-btn mb-icon-btn mb-btn-sm h-11 min-h-11 w-11 min-w-11 rounded-full"
            aria-label={`Изменить задачу «${task.title}»`}
            onClick={() => open({ kind: "task", id: task.id })}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="event-card-body">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <input
            id={cbId}
            type="checkbox"
            className="mb-check mt-1"
            checked={task.done}
            disabled={task.demo}
            onChange={(e) => upsert("tasks", { ...task, done: e.target.checked })}
          />
          <label htmlFor={cbId} className="min-w-0 cursor-pointer">
            <span
              className={cn(
                "event-card-title block",
                task.done && "text-muted-foreground line-through",
              )}
              style={{ flexBasis: "auto", maxWidth: "none" }}
            >
              {task.title}
            </span>
            <span className="mt-1 block text-[14px] font-semibold text-muted-foreground">
              {task.done ? "Выполнено" : dueToday ? "На сегодня" : "Дело"}
            </span>
          </label>
        </div>
        <div className="event-card-art" aria-hidden="true">
          <EventArt kind={task.done ? "other" : kind} />
        </div>
      </div>
    </article>
  );
}
