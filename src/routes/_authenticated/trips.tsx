import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/head";
import { newId, remove, upsert, useView, type Trip } from "@/lib/store";
import { formatDayMonth } from "@/lib/dates";
import { TripSearch } from "@/components/mb/trip-search";
import { DemoBadge, EmptyState, Field, PageHeader } from "@/components/mb/ui";
import { Peeker } from "@/components/mb/peeker";
import { demoToast } from "@/components/mb/task-row";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/trips")({
  head: () => pageHead("Поездки", "Планы поездок в вашем аккаунте: даты, маршрут и заметки."),
  component: TripsPage,
});

function TripsPage() {
  const v = useView();
  const [editing, setEditing] = useState<Trip | null>(null);
  const [n, setN] = useState(0);
  const returnFocus = useRef<HTMLElement | null>(null);
  const blank = (): Trip => ({ id: newId(), title: "", start: v.today, end: v.today, route: "", note: "" });
  const openTrip = (t: Trip) => {
    if (t.demo) return demoToast();
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEditing(t);
    setN((x) => x + 1);
  };
  const trips = [...v.trips].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div>
      <PageHeader kicker="Поездки" title="Куда дальше?">
        <button type="button" onClick={() => openTrip(blank())} className="mb-btn mb-btn-primary">
          <Plus className="h-5 w-5" aria-hidden="true" /> Новая поездка
        </button>
      </PageHeader>
      <TripSearch />
      {trips.length === 0 ? (
        <EmptyState art={<div className="relative aspect-[16/7] w-full overflow-hidden rounded-[22px]" style={{ background: "var(--sun)" }}><Peeker shape="blob" nose look={[0.6, -0.5]} color="var(--teal)" className="absolute -bottom-14 right-6 h-[130%]" /></div>} title="Планов пока нет" text="Добавьте поездку: даты, маршрут и пару заметок в дорогу." action={<button type="button" onClick={() => openTrip(blank())} className="mb-btn mb-btn-primary">Спланировать</button>} />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {trips.map((t, i) => {
            const past = (t.end || t.start) < v.today;
            return (
              <li key={t.id} className={cn("mb-card p-6", past ? "bg-card opacity-80" : "bg-paper", i % 2 && "md:mt-6")}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-words text-2xl font-extrabold">{t.title}</h2>
                    {t.demo && <DemoBadge />}
                    {past && <span className="text-[14px] font-bold uppercase">прошла</span>}
                  </div>
                  <p className="mt-1 font-bold">
                    {formatDayMonth(t.start)}
                    {t.end && t.end !== t.start ? ` — ${formatDayMonth(t.end)}` : ""}
                  </p>
                  {t.route && <p className="mt-3 rounded-2xl border border-dashed border-line px-3 py-2 font-bold">{t.route}</p>}
                  {t.note && <p className="mt-3 text-sm">{t.note}</p>}
                  <button type="button" onClick={() => openTrip(t)} className="mb-btn mb-btn-sm mt-4 mb-btn-light">
                    {t.demo ? "Пример" : "Изменить"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <TripForm key={n} trip={editing} isNew={!v.trips.some((x) => x.id === editing.id)} onDone={() => setEditing(null)} onReturnFocus={() => returnFocus.current?.focus()} />}
      </Dialog>
    </div>
  );
}

function TripForm({ trip, isNew, onDone, onReturnFocus }: { trip: Trip; isNew: boolean; onDone: () => void; onReturnFocus: () => void }) {
  const [t, setT] = useState(trip);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Trip>(k: K, val: Trip[K]) => setT((p) => ({ ...p, [k]: val }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!t.title.trim()) return setErr("Назовите поездку.");
    if (!t.start) return setErr("Укажите дату начала.");
    if (t.end && t.end < t.start) return setErr("Возвращение раньше отъезда.");
    setBusy(true);
    const ok = await upsert("trips", { ...t, title: t.title.trim() });
    setBusy(false);
    if (!ok) return setErr("Не сохранилось — нет связи с аккаунтом. Всё введённое осталось здесь, нажмите «Сохранить» ещё раз.");
    toast.success("Поездка сохранена");
    onDone();
  }
  return (
    <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); onReturnFocus(); }} className="max-h-[92vh] max-w-lg overflow-y-auto rounded-[28px] border border-line bg-milk p-6 sm:rounded-[28px]">
      <DialogHeader>
        <DialogTitle className="mb-display break-words text-left text-[26px] leading-snug sm:text-[30px]">{isNew ? "Новая поездка" : "Изменить поездку"}</DialogTitle>
        <DialogDescription className="text-left">Сохраняется в вашем аккаунте.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Название"><input className="mb-input" value={t.title} onChange={(e) => set("title", e.target.value)} autoFocus /></Field>
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 [&_input]:min-w-0">
          <Field label="Отъезд"><input type="date" className="mb-input" value={t.start} onChange={(e) => set("start", e.target.value)} /></Field>
          <Field label="Возвращение"><input type="date" className="mb-input" value={t.end} onChange={(e) => set("end", e.target.value)} /></Field>
        </div>
        <Field label="Маршрут"><input className="mb-input" placeholder="Город → город" value={t.route} onChange={(e) => set("route", e.target.value)} /></Field>
        <Field label="Заметка"><textarea className="mb-input" value={t.note} onChange={(e) => set("note", e.target.value)} /></Field>
        {err && <p role="alert" className="rounded-2xl border border-line bg-coral px-4 py-3 font-bold">{err}</p>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy} className="mb-btn mb-btn-lg h-auto grow whitespace-normal mb-btn-primary shadow-none">{busy ? "Сохраняю…" : "Сохранить"}</Button>
          {!isNew && (
            <Button variant="secondary" type="button" disabled={busy} className={cn("mb-btn mb-btn-lg h-auto whitespace-normal shadow-none", confirm ? "mb-btn-danger" : "")} onClick={async () => {
              if (busy) return;
              if (!confirm) return setConfirm(true);
              setBusy(true);
              const ok = await remove("trips", t.id);
              setBusy(false);
              if (!ok) return setErr("Не удалось удалить — нет связи с аккаунтом.");
              toast.success("Поездка удалена");
              onDone();
            }}>
              {confirm ? "Точно удалить?" : "Удалить"}
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  );
}
