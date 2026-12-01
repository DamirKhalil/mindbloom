import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { pageHead } from "@/lib/head";
import { useView } from "@/lib/store";
import { PageHeader } from "@/components/mb/ui";
import { useQuickAdd } from "@/components/mb/quick-add";
import { TaskBoard } from "@/components/mb/task-board";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => pageHead("Актуальные дела", "Список задач с отметкой выполнения и фильтрами."),
  component: TasksPage,
});

const FILTERS = [
  { k: "active", label: "Активные" },
  { k: "done", label: "Выполненные" },
  { k: "all", label: "Все" },
] as const;
type F = (typeof FILTERS)[number]["k"];

function TasksPage() {
  const v = useView();
  const { open } = useQuickAdd();
  const [f, setF] = useState<F>("active");
  const done = v.tasks.filter((t) => t.done).length;
  const list = v.tasks
    .filter((t) => (f === "all" ? true : f === "done" ? t.done : !t.done))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? "9999").localeCompare(b.due ?? "9999"));

  return (
    <div>
      <PageHeader kicker="Актуальные дела" title="Что важно сейчас">
        <button type="button" onClick={() => open({ kind: "task" })} className="mb-btn mb-btn-primary">
          <Plus className="h-5 w-5" aria-hidden="true" /> Новая задача
        </button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div>
          <div role="group" aria-label="Фильтр задач" className="mb-5 flex flex-wrap gap-2">
            {FILTERS.map(({ k, label }) => (
              <button
                key={k}
                type="button"
                aria-pressed={f === k}
                onClick={() => setF(k)}
                className={cn("mb-btn mb-btn-sm", f === k ? "bg-ink text-milk" : "")}
              >
                {label}
              </button>
            ))}
          </div>
          {list.length === 0 && v.tasks.length > 0 ? (
            <p className="rounded-3xl border border-dashed border-line p-6 text-lg font-bold">
              {f === "done" ? "Выполненных пока нет." : "Все дела сделаны!"}
            </p>
          ) : (
            <TaskBoard
              tasks={list}
              today={v.today}
              events={v.events}
              emptyTitle="Дел пока нет"
              showCareWhenClear={f !== "done"}
            />
          )}
        </div>
        <aside className="mb-card self-start bg-paper p-6" aria-label="Счетчик">
          <p className="text-sm font-bold text-muted-foreground">Выполнено</p>
          <p className="mb-display mt-1 text-6xl text-plum">
            {done}
            <span className="text-3xl text-muted-foreground"> / {v.tasks.length}</span>
          </p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className="mb-bar h-full rounded-full bg-plum"
              style={{ width: `${v.tasks.length ? (done / v.tasks.length) * 100 : 0}%` }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
