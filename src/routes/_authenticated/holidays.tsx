import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/head";
import { newId, remove, upsert, useView } from "@/lib/store";
import { formatDayMonth } from "@/lib/dates";
import { DemoBadge, Field, PageHeader } from "@/components/mb/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/holidays")({
  head: () => pageHead("Школьные выходные", "Периоды школьных выходных, которые вы добавляете сами."),
  component: HolidaysPage,
});

function HolidaysPage() {
  const v = useView();
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [err, setErr] = useState("");
  const [draftId, setDraftId] = useState(newId);
  const [busy, setBusy] = useState(false);
  const list = [...v.holidays].sort((a, b) => a.start.localeCompare(b.start));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!title.trim() || !start) return setErr("Нужны название и дата начала.");
    if (end && end < start) return setErr("Конец раньше начала.");
    setBusy(true);
    const ok = await upsert("holidays", { id: draftId, title: title.trim(), start, end: end || start });
    setBusy(false);
    if (!ok) return setErr("Не сохранилось — нет связи с аккаунтом. Всё введённое осталось здесь, нажмите «Добавить» ещё раз.");
    setDraftId(newId());
    setTitle(""); setStart(""); setEnd(""); setErr("");
    toast.success("Период добавлен");
  }

  return (
    <div>
      <PageHeader kicker="Школьные выходные" title="Каникулы и паузы" />
      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <form onSubmit={submit} className="mb-card grid gap-4 self-start bg-paper p-6">
          <h2 className="text-2xl font-extrabold">Добавить период</h2>
          <p className="text-sm">Официальный календарь каникул не загружается — впишите даты вашей школы.</p>
          <Field label="Название"><input className="mb-input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <div className="grid gap-3 sm:grid-cols-2 [&_input]:min-w-0">
            <Field label="С"><input type="date" className="mb-input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="По"><input type="date" className="mb-input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
          {err && <p role="alert" className="rounded-2xl border border-line bg-coral px-4 py-3 font-bold">{err}</p>}
          <Button type="submit" disabled={busy} className="mb-btn mb-btn-primary h-auto shadow-none">{busy ? "Сохраняю…" : "Добавить"}</Button>
        </form>
        <section aria-label="Периоды">
          {list.length === 0 ? (
            <div className="mb-card bg-paper p-6">
              <div>
                <p className="text-2xl font-extrabold">Периодов пока нет</p>
                <p className="text-muted-foreground">Добавленные выходные подсветятся полосками в календаре.</p>
              </div>
            </div>
          ) : (
            <ul className="grid gap-3">
              {list.map((h) => (
                <li key={h.id} className="mb-stripes grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border border-line p-1">
                  <div className="min-w-0 rounded-[20px] bg-card px-4 py-3">
                    <p className="flex flex-wrap items-center gap-2 font-extrabold">{h.title} {h.demo && <DemoBadge />}</p>
                    <p className="text-sm">{formatDayMonth(h.start)}{h.end !== h.start ? ` — ${formatDayMonth(h.end)}` : ""}</p>
                  </div>
                  {!h.demo && (
                    <button type="button" className="mb-btn mb-icon-btn mr-2" aria-label={`Удалить «${h.title}»`} onClick={() => { void remove("holidays", h.id).then((ok) => ok ? toast.success("Удалено") : toast.error("Не удалось удалить — нет связи")); }}>
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Link to="/calendar" search={{ view: "month" }} className="mb-btn mt-5">Открыть календарь</Link>
        </section>
      </div>
    </div>
  );
}
