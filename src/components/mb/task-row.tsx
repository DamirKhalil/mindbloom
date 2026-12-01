import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { upsert, type Task } from "@/lib/store";
import { formatShort } from "@/lib/dates";
import { useQuickAdd } from "./quick-add";
import { DemoBadge } from "./ui";

export function TaskRow({ task, today }: { task: Task; today: string }) {
  const { open } = useQuickAdd();
  const overdue = !task.done && task.due && task.due < today;
  const cbId = `task-${task.id}`;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2.5">
      <input
        id={cbId}
        type="checkbox"
        className="mb-check"
        checked={task.done}
        disabled={task.demo}
        onChange={(e) => upsert("tasks", { ...task, done: e.target.checked })}
        aria-describedby={task.demo ? `${cbId}-demo` : undefined}
      />
      <label htmlFor={cbId} className="min-w-0 cursor-pointer">
        <span className={"block truncate font-bold " + (task.done ? "text-muted-foreground line-through" : "")}>{task.title}</span>
        {task.due && (
          <span className={"text-sm " + (overdue ? "font-bold text-destructive" : "text-muted-foreground")}>
            {overdue ? "просрочено · " : ""}до {formatShort(task.due)}
          </span>
        )}
      </label>
      {task.demo ? (
        <span id={`${cbId}-demo`}>
          <DemoBadge />
        </span>
      ) : (
        <button type="button" className="mb-btn mb-icon-btn mb-btn-sm h-11 min-h-11 w-11 min-w-11" aria-label={`Изменить задачу «${task.title}»`} onClick={() => open({ kind: "task", id: task.id })}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

export function demoToast() {
  toast("Это пример", { description: "Демо-записи нельзя менять. Выключите пример в настройках." });
}
