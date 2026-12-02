import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { addGoogleAccount, completeConnect, disconnect, getConnections, saveCalendarSelection, saveSettings, startConnect, syncNow } from "@/lib/cloud.functions";
import { supabase } from "@/integrations/supabase/client";
import { resetStore } from "@/lib/store";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { CalendarDays, Mail } from "lucide-react";
import { waitForGoogleOAuth } from "@/lib/google-oauth-client";

type Conn = "google_mail" | "google_calendar";
const LABEL: Record<Conn, string> = { google_mail: "Gmail", google_calendar: "Google Календарь" };
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);

export function fmtTime(iso?: string | null) {
  return iso ? new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "—";
}

type Overview = Awaited<ReturnType<typeof getConnections>>;
type Acc = Overview["accounts"][number];

const STATUS: Record<string, string> = { connected: "подключено", reconnect: "нужно подключить заново", error: "ошибка", disconnected: "не подключено" };

/** Runs one OAuth popup for one account slot; saves only after the server verified the Google address. */
export function useGoogleConnect() {
  const qc = useQueryClient();
  const start = useServerFn(startConnect);
  const complete = useServerFn(completeConnect);
  const [busy, setBusy] = useState<string | null>(null);
  async function connect(acc: { id: string; label: string }, c: Conn, write = false) {
    const popup = window.open("", "mindbloom-oauth", "width=600,height=720");
    if (!popup) return void toast.error("Браузер заблокировал окно. Разрешите всплывающие окна.");
    setBusy(`${acc.id}:${c}`);
    let cancel = () => {};
    try {
      const { authorizationUrl, attemptId } = await start({ data: { connector: c, accountId: acc.id, write } });
      const done = waitForGoogleOAuth(popup, c);
      cancel = done.cancel;
      popup.location.href = authorizationUrl;
      const code = await done.promise;
      const r = await complete({ data: { code, connector: c, attemptId } });
      if (!r.ok) { toast.error(r.error); return false; }
      toast.success(write ? `${acc.label}: можно создавать события (${r.email})` : `${acc.label} · ${LABEL[c]}: доступ подтверждён (${r.email})`);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось подключить");
      return false;
    } finally {
      cancel();
      popup.close();
      setBusy(null);
      qc.invalidateQueries();
    }
  }
  return { connect, busy };
}

function AccountCard({ a, d, busy, onConnect }: { a: Acc; d: Overview; busy: string | null; onConnect: (a: Acc, c: Conn, write?: boolean) => void }) {
  const qc = useQueryClient();
  const unlink = useServerFn(disconnect);
  const saveCals = useServerFn(saveCalendarSelection);
  const unlinkM = useMutation({ mutationFn: (c: Conn) => unlink({ data: { connector: c, accountId: a.id } }), onSuccess: (_d, c) => { toast.success(`${a.label} · ${LABEL[c]}: доступ отозван`); qc.invalidateQueries(); }, onError: () => toast.error("Не удалось отозвать — попробуйте снова.") });
  const cals = d.calendars.filter((c) => c.account_id === a.id);
  const calM = useMutation({ mutationFn: (ids: string[]) => saveCals({ data: { accountId: a.id, calendarIds: ids } }), onSuccess: () => { toast.success("Календари сохранены"); qc.invalidateQueries(); }, onError: () => toast.error("Не удалось сохранить календари") });
  const selected = cals.filter((c) => c.selected).map((c) => c.calendar_id);
  return (
    <li className="rounded-[8px] border border-line bg-card p-4" data-testid={`account-${a.label}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
        <h3 className="min-w-0 break-words text-[17px] font-bold">{a.label}</h3>
        <span className="min-w-0 break-all text-right text-[14px] text-muted-foreground">{a.expected_email ?? "адрес определится при подключении"}</span>
      </div>
      <ul className="mt-2 grid gap-2">
        {a.links.map((l) => {
          const c = l.connector as Conn;
          const label = !d.clientReady[c] ? "ожидает настройки" : STATUS[l.status] ?? l.status;
          const isBusy = busy === `${a.id}:${c}`;
          return (
            <li key={c} className="border-t border-line pt-2">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
                {c === "google_mail" ? <Mail className="h-4 w-4 text-teal" aria-hidden="true" /> : <CalendarDays className="h-4 w-4" aria-hidden="true" />}
                <p className="min-w-0 text-[15px]"><b>{LABEL[c]}</b> · <span data-testid={`status-${a.label}-${c}`}>{label}</span>{l.email && <span className="break-all text-muted-foreground"> · {l.email}</span>}</p>
              </div>
              {l.error && <p className="mt-1 text-[14px] text-destructive">{l.error}</p>}
              {l.lastSync && <p className="text-[14px] text-muted-foreground">Обновлено: {fmtTime(l.lastSync)}</p>}
              {c === "google_calendar" && l.status !== "disconnected" && <p className="text-[14px] text-muted-foreground">{l.canWrite ? "Можно создавать события (только после вашей проверки)." : "Только чтение."}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" className="mb-btn mb-btn-sm mb-btn-primary h-auto max-w-full whitespace-normal px-3 shadow-none" disabled={!d.clientReady[c] || busy !== null} onClick={() => onConnect(a, c)}>
                  {isBusy ? "Жду Google…" : l.status === "disconnected" ? "Подключить" : l.status === "connected" ? "Переподключить" : "Подключить заново"}
                </Button>
                {c === "google_calendar" && l.status === "connected" && !l.canWrite && <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto whitespace-normal shadow-none" disabled={busy !== null} onClick={() => onConnect(a, c, true)}>Разрешить создавать события</Button>}
                {l.status !== "disconnected" && <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto shadow-none" disabled={unlinkM.isPending || busy !== null} onClick={() => unlinkM.mutate(c)}>Отозвать</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      {cals.length > 0 && (
        <fieldset className="mt-3 border-t border-line pt-2">
          <legend className="text-[15px] font-bold">Показывать календари</legend>
          {cals.map((cal) => (
            <label key={cal.calendar_id} className="mt-1 flex min-h-11 items-center gap-3 text-[15px]">
              <input type="checkbox" className="mb-check" checked={cal.selected} disabled={calM.isPending || (selected.length === 1 && cal.selected)}
                onChange={(e) => calM.mutate(e.target.checked ? [...selected, cal.calendar_id] : selected.filter((x) => x !== cal.calendar_id))} />
              <span className="min-w-0 break-words">{cal.summary}{cal.is_primary ? " (основной)" : ""}</span>
            </label>
          ))}
        </fieldset>
      )}
    </li>
  );
}

function AddAccount() {
  const qc = useQueryClient();
  const add = useServerFn(addGoogleAccount);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ label: "", email: "" });
  const m = useMutation({ mutationFn: () => add({ data: f }), onSuccess: (r) => { if (!r.ok) return void toast.error(r.error); toast.success("Аккаунт добавлен. Теперь подключите его — войти нужно именно этим адресом."); setF({ label: "", email: "" }); setOpen(false); qc.invalidateQueries(); }, onError: () => toast.error("Проверьте имя и адрес.") });
  if (!open) return <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto w-fit shadow-none" onClick={() => setOpen(true)}>Добавить аккаунт Google</Button>;
  return (
    <form className="grid gap-2 rounded-[8px] border border-line p-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <label className="grid gap-1 text-[14px] font-bold">Имя<input className="mb-input min-h-11" required maxLength={40} value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></label>
      <label className="grid gap-1 text-[14px] font-bold">Адрес Google<input className="mb-input min-h-11" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <div className="flex gap-2"><Button type="submit" className="mb-btn mb-btn-sm mb-btn-primary h-auto shadow-none" disabled={m.isPending}>Добавить</Button><Button variant="ghost" type="button" className="mb-btn mb-btn-sm h-auto" onClick={() => setOpen(false)}>Отмена</Button></div>
    </form>
  );
}

export function ConnectionsPanel() {
  const qc = useQueryClient();
  const fetchConns = useServerFn(getConnections);
  const q = useQuery({ queryKey: ["connections"], queryFn: () => fetchConns() });
  const save = useServerFn(saveSettings);
  const sync = useServerFn(syncNow);
  const { connect, busy } = useGoogleConnect();
  const [form, setForm] = useState({ daily_enabled: false, daily_time: "07:00" });
  useEffect(() => { if (q.data) setForm({ daily_enabled: q.data.settings.daily_enabled, daily_time: q.data.settings.daily_time }); }, [q.data]);
  const saveM = useMutation({ mutationFn: () => save({ data: form }), onSuccess: () => { toast.success("Сохранено"); qc.invalidateQueries({ queryKey: ["connections"] }); }, onError: () => toast.error("Не удалось сохранить") });
  const syncM = useMutation({ mutationFn: () => sync(), onSuccess: (r) => { r.calendar || r.mail ? toast.error(`Обновлено с ошибками: ${[r.calendar, r.mail].filter(Boolean).join("; ")}`) : toast.success("Обновлено"); qc.invalidateQueries(); }, onError: () => toast.error("Не удалось обновить — проверьте связь.") });

  if (q.isPending) return <p className="mt-4">Загружаю подключения…</p>;
  if (q.isError) return <p className="mt-4">Не удалось загрузить подключения. <button type="button" className="font-bold underline" onClick={() => q.refetch()}>Повторить</button></p>;
  const d = q.data;
  const anyConnected = d.status.some((s) => s.status === "connected");
  return (
    <div className="mt-4 grid gap-4">
      <ul className="grid items-start gap-3 md:grid-cols-2">
        {d.accounts.map((a) => <AccountCard key={a.id} a={a} d={d} busy={busy} onConnect={(acc, c, w) => void connect(acc, c, w)} />)}
      </ul>
      <AddAccount />
      <p className="text-[14px] text-muted-foreground">Каждый аккаунт разрешает доступ сам, в своём окне Google; сохраняется, только если адрес совпал. Почта — только чтение: последние 20 писем за 7 дней, текст открывается по запросу. Календарь — чтение; создание событий включается отдельно для каждого аккаунта.</p>

      <div className="border-t border-line py-3">
        <p className="text-[17px] font-bold">Автообновление</p>
        <p className="mt-2 text-[14px] text-muted-foreground">
          Почта и календарь обновляются на сервере каждый день около <b>07:00</b> и <b>16:00</b> (Барселона / Мадрид), даже если приложение закрыто. Расписание детей, задачи и заметки уже хранятся в аккаунте и подтягиваются при открытии.
        </p>
        <p className="mt-4 text-[17px] font-bold">Утренняя сводка</p>
        <label className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-[15px]">
          <span className="min-w-0">Готовить автоматически</span>
          <Switch className="shrink-0" checked={form.daily_enabled} onCheckedChange={(v) => setForm({ ...form, daily_enabled: v })} aria-label="Готовить сводку автоматически" />
        </label>
        <label className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-[15px]">Время сводки (Мадрид)
          <select className="mb-input min-h-11 w-28" value={form.daily_time} onChange={(e) => setForm({ ...form, daily_time: e.target.value })}>
            {HOURS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </label>
        <p className="mt-2 text-[14px] text-muted-foreground" data-testid="schedule-status">
          {!anyConnected
            ? "Ожидает подключения: без Gmail или Календаря автообновление и сводка не запускаются."
            : d.settings.daily_enabled
              ? `Сводка включена около ${d.settings.daily_time}; почта и календарь — в 07:00 и 16:00.`
              : "Сводка выключена. Почта и календарь всё равно обновляются в 07:00 и 16:00."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="mb-btn mb-btn-sm mb-btn-primary h-auto shadow-none" onClick={() => saveM.mutate()} disabled={saveM.isPending}>Сохранить</Button>
        <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto shadow-none" onClick={() => syncM.mutate()} disabled={!anyConnected || syncM.isPending}>{syncM.isPending ? "Обновляю…" : "Обновить сейчас"}</Button>
      </div>
    </div>
  );
}

export function AccountPanel() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null)); }, []);
  async function out() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    resetStore();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <p className="min-w-0 break-words text-[15px]">Вы вошли как <b>{email ?? "…"}</b></p>
      <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto shrink-0 shadow-none" onClick={out}>Выйти</Button>
    </div>
  );
}
