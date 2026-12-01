import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteEventDraft, getConnections, getEventDrafts, saveGoogleEvent } from "@/lib/cloud.functions";
import { formatLong, todayKey } from "@/lib/dates";
import { parseEventDraft } from "@/lib/event-draft";
import { useGoogleConnect } from "./connections";

type Form = { accountId: string; calendarId: string; title: string; date: string; start: string; end: string; location: string };
const empty = (date: string): Form => ({ accountId: "", calendarId: "", title: "", date, start: "", end: "", location: "" });
const MISSING: Record<string, string> = { account: "чей календарь", title: "название", date: "дату", start: "время начала", end: "время окончания" };

/** Create a Google event: dictated or typed text → editable fields → review → explicit save. */
export function GoogleEventButton({ date }: { date: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto whitespace-normal shadow-none" onClick={() => setOpen(true)}><CalendarPlus className="h-4 w-4" aria-hidden="true" /> В Google</Button>
      <Dialog open={open} onOpenChange={setOpen}>{open && <GoogleEventForm date={date} onDone={() => setOpen(false)} />}</Dialog>
    </>
  );
}

function GoogleEventForm({ date, onDone }: { date: string; onDone: () => void }) {
  const qc = useQueryClient();
  const fetchConns = useServerFn(getConnections);
  const conns = useQuery({ queryKey: ["connections"], queryFn: () => fetchConns() });
  const fetchDrafts = useServerFn(getEventDrafts);
  const drafts = useQuery({ queryKey: ["event-drafts"], queryFn: () => fetchDrafts() });
  const removeDraft = useServerFn(deleteEventDraft);
  const save = useServerFn(saveGoogleEvent);
  const { connect, busy } = useGoogleConnect();
  const [text, setText] = useState("");
  const [draftId, setDraftId] = useState<string | null>(null);
  const [f, setF] = useState<Form>(empty(date));
  const [notes, setNotes] = useState<string | null>(null);
  const [review, setReview] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);

  const accounts = conns.data?.accounts ?? [];
  const acc = accounts.find((a) => a.id === f.accountId);
  const calLink = acc?.links.find((l) => l.connector === "google_calendar");
  const writable = useMemo(() => (conns.data?.calendars ?? []).filter((c) => c.account_id === f.accountId && ["owner", "writer"].includes(c.access_role)), [conns.data, f.accountId]);
  const cal = writable.find((c) => c.calendar_id === f.calendarId);
  const set = (p: Partial<Form>) => { setF((x) => ({ ...x, ...p })); setReview(false); setKey(crypto.randomUUID()); setError(null); };

  function parse(source = text, hint: string | null = null) {
    const r = parseEventDraft(hint ? `${hint} ${source}` : source, todayKey(), accounts.map((a) => ({ id: a.id, label: a.label })));
    const primary = (conns.data?.calendars ?? []).find((c) => c.account_id === r.accountId && c.is_primary && ["owner", "writer"].includes(c.access_role));
    set({ accountId: r.accountId ?? "", calendarId: primary?.calendar_id ?? "", title: r.title, date: r.date ?? date, start: r.start ?? "", end: r.end ?? "" });
    setNotes([
      r.accountId ? `Календарь: «${r.accountHint}» — по имени в тексте.` : r.accountHint === "несколько имён" ? "В тексте несколько имён — выберите календарь сами." : "Имя в тексте не найдено — выберите, чей календарь.",
      r.missing.filter((m) => m !== "account").length ? `Не удалось понять: ${r.missing.filter((m) => m !== "account").map((m) => MISSING[m]).join(", ")}${r.missing.includes("date") ? ` (стоит дата ${formatLong(r.date ?? date)} — проверьте)` : ""}.` : "Проверьте всё перед сохранением.",
    ].join(" "));
  }

  const m = useMutation({
    mutationFn: () => save({ data: { idempotencyKey: key, accountId: f.accountId, calendarId: f.calendarId, title: f.title.trim(), date: f.date, start: f.start, end: f.end, timeZone: "Europe/Madrid", location: f.location.trim() || undefined } }),
    onSuccess: async (r) => {
      if (!r.ok) { setError(r.error); return; }
      toast.success(r.duplicate ? "Это событие уже было сохранено в Google." : `Сохранено в Google: ${acc?.label}`);
      if (draftId) await removeDraft({ data: { id: draftId } }).catch(() => toast.error("Событие сохранено, но черновик не удалился."));
      qc.invalidateQueries();
      onDone();
    },
    onError: () => setError("Нет связи — событие не сохранено. Можно повторить, дубля не будет."),
  });

  const ready = !!(f.accountId && cal && f.title.trim() && f.date && f.start && f.end && f.end > f.start);
  return (
    <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto rounded-[28px] border border-line bg-milk p-5 sm:p-6">
      <DialogHeader>
        <DialogTitle className="text-[22px] font-extrabold">Событие в Google Календарь</DialogTitle>
        <DialogDescription>Скажите или напишите, например: «добавь Дамиру стоматолог завтра с 10 до 11». Приглашения никому не отправляются; сохраняется только после вашей проверки.</DialogDescription>
      </DialogHeader>
      {conns.isPending ? <p>Загружаю календари…</p> : (
        <div className="grid gap-3">
          {!!drafts.data?.length && (
            <div className="rounded-xl border border-line bg-card p-3">
              <p className="text-[14px] font-bold">Черновики из ChatGPT</p>
              <ul className="mt-1 grid gap-1">{drafts.data.map((d) => (
                <li key={d.id}><button type="button" className="min-h-10 w-full break-words text-left text-[15px] underline" onClick={() => { setText(d.text); setDraftId(d.id); parse(d.text, d.accountHint); }}>{d.text}</button></li>
              ))}</ul>
            </div>
          )}
          <label className="grid gap-1 text-[14px] font-bold">Текст (можно надиктовать с клавиатуры телефона)
            <textarea className="mb-input min-h-20 font-normal" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} />
          </label>
          <Button type="button" variant="secondary" className="mb-btn mb-btn-sm h-auto w-fit shadow-none" disabled={!text.trim()} onClick={() => parse()}>Разобрать текст</Button>
          {notes && <p className="rounded-xl bg-card p-2 text-[14px]" role="status">{notes}</p>}

          <fieldset className="grid gap-1">
            <legend className="text-[14px] font-bold">Чей календарь</legend>
            <div className="flex flex-wrap gap-2">{accounts.map((a) => (
              <label key={a.id} className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3 text-[15px]">
                <input type="radio" name="g-account" checked={f.accountId === a.id} onChange={() => { const p = (conns.data?.calendars ?? []).find((c) => c.account_id === a.id && c.is_primary && ["owner", "writer"].includes(c.access_role)); set({ accountId: a.id, calendarId: p?.calendar_id ?? "" }); }} />{a.label}
              </label>
            ))}</div>
          </fieldset>
          {acc && calLink?.status !== "connected" && <p className="text-[14px] text-destructive">Google Календарь «{acc.label}» не подключён — подключите его в настройках.</p>}
          {acc && calLink?.status === "connected" && !calLink.canWrite && (
            <div className="rounded-xl bg-card p-3 text-[14px]">
              <p>Для «{acc.label}» пока только чтение. Нужно отдельное разрешение Google на создание событий (только события, без настроек календаря).</p>
              <Button type="button" className="mb-btn mb-btn-sm mb-btn-primary mt-2 h-auto whitespace-normal shadow-none" disabled={busy !== null} onClick={() => void connect(acc, "google_calendar", true)}>Разрешить создавать события</Button>
            </div>
          )}
          {acc && calLink?.canWrite && (
            <label className="grid gap-1 text-[14px] font-bold">Календарь
              <select className="mb-input min-h-11 font-normal" value={f.calendarId} onChange={(e) => set({ calendarId: e.target.value })}>
                <option value="">— выберите —</option>
                {writable.map((c) => <option key={c.calendar_id} value={c.calendar_id}>{c.summary}{c.is_primary ? " (основной)" : ""}</option>)}
              </select>
            </label>
          )}
          <label className="grid gap-1 text-[14px] font-bold">Название<input className="mb-input min-h-11 font-normal" maxLength={300} value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
            <label className="grid min-w-0 gap-1 text-[14px] font-bold">Дата<input type="date" className="mb-input min-h-11 min-w-0 font-normal" value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
            <label className="grid min-w-0 gap-1 text-[14px] font-bold">Начало<input type="time" className="mb-input min-h-11 min-w-0 font-normal" value={f.start} onChange={(e) => set({ start: e.target.value })} /></label>
            <label className="grid min-w-0 gap-1 text-[14px] font-bold">Конец<input type="time" className="mb-input min-h-11 min-w-0 font-normal" value={f.end} onChange={(e) => set({ end: e.target.value })} /></label>
          </div>
          <p className="text-[13px] text-muted-foreground">Google требует время окончания — мы его не придумываем.</p>
          <label className="grid gap-1 text-[14px] font-bold">Место (необязательно)<input className="mb-input min-h-11 font-normal" maxLength={300} value={f.location} onChange={(e) => set({ location: e.target.value })} /></label>

          {review && ready && (
            <div className="rounded-xl border-2 border-ink bg-card p-3 text-[15px]" data-testid="event-review">
              <p className="font-bold">Проверьте:</p>
              <p>Календарь: <b>{acc?.label}</b> · {cal?.summary} ({calLink?.email})</p>
              <p className="break-words">«{f.title.trim()}»{f.location.trim() ? `, ${f.location.trim()}` : ""}</p>
              <p>{formatLong(f.date)}, {f.start}–{f.end} · Europe/Madrid</p>
            </div>
          )}
          {error && <p role="alert" className="text-[15px] text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {!review ? <Button type="button" className="mb-btn mb-btn-primary h-auto shadow-none" disabled={!ready} onClick={() => setReview(true)}>Проверить</Button>
              : <Button type="button" className="mb-btn mb-btn-primary h-auto shadow-none" disabled={!ready || m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Сохраняю…" : error ? "Повторить сохранение" : "Сохранить в Google"}</Button>}
            <Button type="button" variant="ghost" className="mb-btn h-auto" onClick={onDone}>Отмена</Button>
          </div>
          {!ready && <p className="text-[13px] text-muted-foreground">Чтобы продолжить, нужны: календарь, название, дата, начало и конец (позже начала).</p>}
        </div>
      )}
    </DialogContent>
  );
}
