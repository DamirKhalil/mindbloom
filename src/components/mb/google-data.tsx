import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { getMessageBody, getSynced, prepareDay, syncNow } from "@/lib/cloud.functions";
import { todayKey } from "@/lib/dates";
import { AccountSwitch } from "./account-switch";
import { fmtTime } from "./connections";

const hm = (iso: string | null) => (iso ? new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "");

export function useSynced() {
  const fetchSynced = useServerFn(getSynced);
  const day = todayKey();
  return useQuery({ queryKey: ["synced", day], queryFn: () => fetchSynced({ data: { day } }) });
}
type Synced = Awaited<ReturnType<typeof getSynced>>;

/** One line per account: status, verified address, and a way to fix it. */
function AccountStatus({ d, connector, only }: { d: Synced; connector: "google_mail" | "google_calendar"; only: string | null }) {
  const rows = d.accounts.filter((a) => !only || a.id === only).map((a) => ({ a, l: a.links.find((l) => l.connector === connector)! }));
  return (
    <ul className="mt-1 grid gap-0.5 text-[14px]" data-testid={`account-status-${connector}`}>
      {rows.map(({ a, l }) => (
        <li key={a.id} className="min-w-0 break-words">
          <b>{a.label}</b>{l.email ? ` · ${l.email}` : ""} · {l.status === "connected" ? <span className="text-muted-foreground">обновлено {fmtTime(l.lastSync)}</span>
            : l.status === "disconnected" ? <Link to="/settings" hash="integrations" className="font-bold underline">подключить</Link>
            : <span className="text-destructive">{l.status === "reconnect" ? "нужно подключить заново" : l.error ?? "ошибка"} · <Link to="/settings" hash="integrations" className="font-bold underline">исправить</Link></span>}
        </li>
      ))}
    </ul>
  );
}

/** Today: combined brief + Google events, each labelled with its account. */
export function GoogleToday() {
  const q = useSynced();
  const qc = useQueryClient();
  const prep = useServerFn(prepareDay);
  const m = useMutation({ mutationFn: () => prep(), onSuccess: (r) => { r.error ? toast.error(r.error) : toast.success("Сводка готова"); qc.invalidateQueries({ queryKey: ["synced"] }); }, onError: () => toast.error("Не удалось подготовить сводку — проверьте связь и повторите.") });
  if (q.isPending) return <section className="rounded-[28px] bg-card p-6"><p>Загружаю данные Google…</p></section>;
  if (q.isError) return <section className="rounded-[28px] bg-card p-6"><p>Не удалось загрузить данные Google. <button type="button" className="font-bold underline" onClick={() => q.refetch()}>Повторить</button></p></section>;
  const d = q.data;
  const connected = d.status.some((s) => s.status === "connected");
  return (
    <section aria-labelledby="brief-title" className="grid gap-5 rounded-[28px] bg-card p-5 md:p-7 lg:grid-cols-2">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="brief-title" className="text-[24px] font-extrabold">Сводка на сегодня</h2>
          <button type="button" className="mb-btn mb-btn-sm mb-btn-primary" disabled={!connected || m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Готовлю…" : "Подготовить мой день"}</button>
        </div>
        {d.brief ? (
          <>
            <p className="mt-3 whitespace-pre-line break-words">{d.brief.content}</p>
            <p className="mt-2 text-[14px] text-muted-foreground">Собрано автоматически {fmtTime(d.brief.generated_at)} из событий, писем и задач — без ИИ.</p>
          </>
        ) : (
          <p className="mt-3">{connected ? "Сводки за сегодня пока нет." : "Ожидает подключения: подключите Gmail или Google Календарь в настройках."}</p>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-[20px] font-extrabold">Из Google Календаря</h3>
        <AccountStatus d={d} connector="google_calendar" only={null} />
        {d.events.length ? (
          <ul className="mt-3 grid gap-2">
            {d.events.map((e) => (
              <li key={`${e.account_id}:${e.calendar_id}:${e.event_id}`} className="rounded-2xl bg-milk p-3">
                <p className="break-words font-bold">{e.all_day ? "Весь день" : `${hm(e.start_at)}–${hm(e.end_at)}`} · {e.summary}</p>
                <p className="text-[14px] text-muted-foreground">{e.account}{e.location ? ` · ${e.location}` : ""}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-[15px]">На сегодня событий из Google нет.</p>}
      </div>
    </section>
  );
}

function MessageBody({ accountId, messageId }: { accountId: string; messageId: string }) {
  const fetchBody = useServerFn(getMessageBody);
  const q = useQuery({ queryKey: ["mail-body", accountId, messageId], queryFn: () => fetchBody({ data: { accountId, messageId } }), staleTime: 10 * 60_000 });
  if (q.isPending) return <p className="mt-2 text-[15px]">Загружаю текст…</p>;
  if (q.isError || !q.data.ok) return <p className="mt-2 text-[15px] text-destructive">{q.data && !q.data.ok ? q.data.error : "Не удалось загрузить текст."} <button type="button" className="font-bold underline" onClick={() => q.refetch()}>Повторить</button></p>;
  return (
    <div className="mt-2">
      <p className="text-[13px] text-muted-foreground">
        Показан только текст: картинки, ссылки-трекеры и скрипты письма не загружаются.
      </p>
      <div className="mb-mail-body" data-testid="mail-body">
        {q.data.text || "(в письме нет текста)"}
      </div>
    </div>
  );
}

function senderLabel(raw: string) {
  const name = raw.split("<")[0]?.trim();
  return name || raw;
}

export function GoogleMailList() {
  const q = useSynced();
  const qc = useQueryClient();
  const sync = useServerFn(syncNow);
  const [only, setOnly] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const m = useMutation({ mutationFn: () => sync(), onSuccess: (r) => { r.mail ? toast.error(`Не всё обновилось: ${r.mail}`) : toast.success("Почта обновлена"); qc.invalidateQueries(); }, onError: () => toast.error("Не удалось обновить почту — проверьте связь и повторите.") });
  if (q.isPending) return <p>Загружаю письма…</p>;
  if (q.isError) return <p>Не удалось загрузить письма. <button type="button" className="font-bold underline" onClick={() => q.refetch()}>Повторить</button></p>;
  const d = q.data;
  const mailAccounts = d.accounts.filter((a) => a.links.some((l) => l.connector === "google_mail" && l.status !== "disconnected"));
  if (!mailAccounts.length) return null;
  const msgs = d.messages.filter((x) => !only || x.account_id === only);
  return (
    <section aria-labelledby="inbox-title" className="mb-8 rounded-[28px] bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="inbox-title" className="text-[24px] font-extrabold">Последние письма</h2>
        <button type="button" className="mb-btn mb-btn-sm bg-paper" disabled={m.isPending} onClick={() => m.mutate()}>{m.isPending ? "Обновляю…" : "Обновить сейчас"}</button>
      </div>
      <div className="mt-3"><AccountSwitch label="Чья почта" accounts={mailAccounts.map((a) => ({ id: a.id, label: a.label }))} value={only} onChange={setOnly} /></div>
      <AccountStatus d={d} connector="google_mail" only={only} />
      {msgs.length ? (
        <ul className="mt-4 grid gap-3">
          {msgs.map((msg) => {
            const key = `${msg.account_id}:${msg.message_id}`;
            const open = openId === key;
            return (
              <li key={key} className="mb-mail-row min-w-0" data-unread={msg.unread}>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={"break-words text-[17px] " + (msg.unread ? "font-extrabold" : "font-semibold")}>
                        {msg.subject}
                      </p>
                      {msg.unread && (
                        <span className="rounded-full bg-chartreuse/40 px-2 py-0.5 text-[12px] font-bold">
                          новое
                        </span>
                      )}
                    </div>
                    <p className="mt-1 break-words text-[14px] text-muted-foreground">
                      <span
                        className="mr-1 inline-flex rounded-full bg-card px-2 py-0.5 font-bold text-ink"
                        data-testid="mail-account"
                      >
                        {msg.account}
                      </span>
                      {senderLabel(msg.sender)} · {fmtTime(msg.received_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="mb-btn mb-btn-sm bg-card ring-1 ring-line"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : key)}
                    >
                      {open ? "Скрыть" : "Читать"}
                    </button>
                    {msg.link && (
                      <a
                        href={msg.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mb-btn mb-btn-sm bg-card ring-1 ring-line"
                      >
                        В Gmail
                      </a>
                    )}
                  </div>
                </div>
                {open && <MessageBody accountId={msg.account_id} messageId={msg.message_id} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3">За последние 7 дней писем нет.</p>
      )}
    </section>
  );
}
