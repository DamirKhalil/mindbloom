import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { newId, remove, upsert, useData, type CalEvent, type Note, type Task } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import { Field } from "./ui";
import { deriveNote } from "@/lib/note-title";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type Kind = "note" | "task" | "event";
export type Target = { kind: Kind; id?: string; date?: string };

const Ctx = createContext<{ open: (t?: Partial<Target>) => void }>({ open: () => {} });
export const useQuickAdd = () => useContext(Ctx);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [n, setN] = useState(0);
  const returnFocus = useRef<HTMLElement | null>(null);
  const open = useCallback((t?: Partial<Target>) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const next: Target = { kind: t?.kind ?? "note" };
    if (t?.id) next.id = t.id;
    if (t?.date) next.date = t.date;
    setTarget(next);
    setN((x) => x + 1);
  }, []);
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        {target && <EntryForm key={n} target={target} onDone={() => setTarget(null)} onReturnFocus={() => returnFocus.current?.focus()} />}
      </Dialog>
    </Ctx.Provider>
  );
}

type Form = {
  title: string;
  body: string;
  pinned: boolean;
  due: string;
  date: string;
  start: string;
  end: string;
  place: string;
  done: boolean;
};

const KINDS: { k: Kind; label: string; cls: string }[] = [
  { k: "note", label: "Заметка", cls: "mb-btn-primary" },
  { k: "task", label: "Задача", cls: "mb-btn-primary" },
  { k: "event", label: "Событие", cls: "mb-btn-primary" },
];

function EntryForm({ target, onDone, onReturnFocus }: { target: Target; onDone: () => void; onReturnFocus: () => void }) {
  const data = useData();
  const editing = !!target.id;
  const [kind, setKind] = useState<Kind>(target.kind);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState<Form>(() => {
    const base: Form = {
      title: "",
      body: "",
      pinned: false,
      due: "",
      date: target.date ?? todayKey(),
      start: "",
      end: "",
      place: "",
      done: false,
    };
    if (!target.id) return base;
    if (target.kind === "note") {
      const x = data.notes.find((i) => i.id === target.id);
      if (x) return { ...base, title: x.title, body: x.body, pinned: x.pinned };
    } else if (target.kind === "task") {
      const x = data.tasks.find((i) => i.id === target.id);
      if (x)
        return {
          ...base,
          title: x.title,
          due: x.due ?? "",
          done: x.done,
          start: x.start ?? "",
          end: x.end ?? "",
          place: x.place ?? "",
          pinned: !!x.remind,
        };
    } else {
      const x = data.events.find((i) => i.id === target.id);
      if (x)
        return {
          ...base,
          title: x.title,
          date: x.date,
          start: x.start ?? "",
          end: x.end ?? "",
          place: x.place ?? "",
          body: x.note ?? "",
        };
    }
    return base;
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const [id] = useState(() => target.id ?? newId()); // stable across retries

  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    let save: Promise<boolean>;
    const title = f.title.trim();
    if (kind === "note") {
      if (!title && !f.body.trim()) return setError("Добавьте заголовок или текст.");
      const note: Note = {
        id,
        ...deriveNote(f.body, title),
        pinned: f.pinned,
        updatedAt: Date.now(),
      };
      save = upsert("notes", note);
    } else if (kind === "task") {
      if (!title) return setError("Как называется задача?");
      if (f.start && f.end && f.end < f.start) return setError("Окончание раньше начала.");
      const prev = data.tasks.find((t) => t.id === id);
      const task: Task = { id, title, done: f.done, createdAt: prev?.createdAt ?? Date.now() };
      if (f.due) task.due = f.due;
      if (f.start) task.start = f.start;
      if (f.end) task.end = f.end;
      if (f.place.trim()) task.place = f.place.trim();
      if (f.pinned) task.remind = true;
      save = upsert("tasks", task);
    } else {
      if (!title) return setError("Как называется событие?");
      if (!f.date) return setError("Выберите дату.");
      if (f.start && f.end && f.end < f.start) return setError("Окончание раньше начала.");
      const ev: CalEvent = { id, title, date: f.date };
      if (f.start) ev.start = f.start;
      if (f.end) ev.end = f.end;
      if (f.place.trim()) ev.place = f.place.trim();
      if (f.body.trim()) ev.note = f.body.trim();
      save = upsert("events", ev);
    }
    setBusy(true);
    const ok = await save;
    setBusy(false);
    if (!ok)
      return setError(
        "Не сохранилось — нет связи с аккаунтом. Всё введённое осталось здесь, нажмите «Сохранить» ещё раз.",
      );
    toast.success(editing ? "Изменения сохранены" : "Записано");
    onDone();
  }

  async function del() {
    if (!target.id || busy) return;
    if (!confirmDel) return setConfirmDel(true);
    setBusy(true);
    const ok = await remove(kind === "note" ? "notes" : kind === "task" ? "tasks" : "events", target.id);
    setBusy(false);
    if (!ok)
      return setError("Не удалось удалить — нет связи с аккаунтом. Попробуйте ещё раз.");
    toast.success("Удалено");
    onDone();
  }

  const titles: Record<Kind, string> = { note: "заметку", task: "задачу", event: "событие" };

  return (
    <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); onReturnFocus(); }} className="max-h-[92vh] max-w-lg overflow-y-auto rounded-[28px] border border-line bg-milk p-6 sm:rounded-[28px]">
      <DialogHeader>
        <DialogTitle className="mb-display break-words text-left text-[26px] leading-snug sm:text-[30px]">
          {editing ? `Изменить ${titles[kind]}` : "Записать"}
        </DialogTitle>
        <DialogDescription className="text-left">Сохраняется в вашем аккаунте.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        {!editing && (
          <div role="radiogroup" aria-label="Что записать" className="grid grid-cols-3 gap-2">
            {KINDS.map(({ k, label, cls }) => (
              <Button variant="secondary"
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                disabled={busy}
                className={cn("mb-btn mb-btn-sm h-auto min-w-0 whitespace-normal px-2 shadow-none", kind === k ? cls : "")}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        {(kind !== "note" || editing) && (
          <Field label={kind === "note" ? "Заголовок" : "Название"}>
            <input
              className="mb-input"
              value={f.title}
              onChange={(e) => set("title", e.target.value)}
              autoFocus
            />
          </Field>
        )}
        {kind === "note" && (
          <>
            <Field label="Текст">
              <textarea
                className="mb-input"
                value={f.body}
                onChange={(e) => set("body", e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-3 font-bold">
              <input
                type="checkbox"
                className="mb-check"
                checked={f.pinned}
                onChange={(e) => set("pinned", e.target.checked)}
              />
              Закрепить наверху
            </label>
          </>
        )}
        {kind === "task" && (
          <>
            <Field label="Срок (необязательно)">
              <input
                type="date"
                className="mb-input"
                value={f.due}
                onChange={(e) => set("due", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Начало">
                <input type="time" className="mb-input" value={f.start} onChange={(e) => set("start", e.target.value)} />
              </Field>
              <Field label="Конец">
                <input type="time" className="mb-input" value={f.end} onChange={(e) => set("end", e.target.value)} />
              </Field>
            </div>
            <Field label="Место / подпись">
              <input
                className="mb-input"
                value={f.place}
                onChange={(e) => set("place", e.target.value)}
                placeholder="Школа · Альберт"
              />
            </Field>
            <label className="flex items-center gap-3 font-bold">
              <input
                type="checkbox"
                className="mb-check"
                checked={f.pinned}
                onChange={(e) => set("pinned", e.target.checked)}
              />
              Напоминание
            </label>
            {editing && (
              <label className="flex items-center gap-3 font-bold">
                <input
                  type="checkbox"
                  className="mb-check"
                  checked={f.done}
                  onChange={(e) => set("done", e.target.checked)}
                />
                Выполнено
              </label>
            )}
          </>
        )}
        {kind === "event" && (
          <>
            <Field label="Дата">
              <input
                type="date"
                required
                className="mb-input"
                value={f.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 [&_input]:min-w-0">
              <Field label="Начало">
                <input
                  type="time"
                  className="mb-input"
                  value={f.start}
                  onChange={(e) => set("start", e.target.value)}
                />
              </Field>
              <Field label="Конец">
                <input
                  type="time"
                  className="mb-input"
                  value={f.end}
                  onChange={(e) => set("end", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Место">
              <input
                className="mb-input"
                value={f.place}
                onChange={(e) => set("place", e.target.value)}
              />
            </Field>
            <Field label="Заметка">
              <textarea
                className="mb-input"
                value={f.body}
                onChange={(e) => set("body", e.target.value)}
              />
            </Field>
          </>
        )}
        {error && (
          <p role="alert" className="rounded-2xl border border-line bg-coral px-4 py-3 font-bold">
            {error}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-3">
          <Button type="submit" disabled={busy} className="mb-btn mb-btn-lg h-auto grow whitespace-normal mb-btn-primary shadow-none">
            {busy ? "Сохраняю…" : editing ? "Сохранить" : "Записать"}
          </Button>
          {editing && (
            <Button variant="secondary"
              type="button"
              onClick={del}
              disabled={busy}
              className={cn("mb-btn mb-btn-lg h-auto whitespace-normal shadow-none", confirmDel ? "mb-btn-danger" : "")}
            >
              {confirmDel ? "Точно удалить?" : "Удалить"}
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  );
}
