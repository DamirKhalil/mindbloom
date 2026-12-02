import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronUp,
  Flag,
  MoreVertical,
  Reply,
  Star,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { getMessageBody, getSynced, prepareDay, syncNow } from "@/lib/cloud.functions";
import { addDays, formatDayMonth, todayKey } from "@/lib/dates";
import { MAIL_PRIORITY, mailPriority, senderInitial, senderLabel } from "@/lib/mail-priority";
import { cn } from "@/lib/utils";
import { AccountSwitch } from "./account-switch";
import { fmtTime } from "./connections";
import { useQuickAdd } from "./quick-add";

const hm = (iso: string | null) => (iso ? new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "");
const dayFromIso = (iso: string | null) => todayKey(iso ? new Date(iso) : new Date());
const clock = (iso: string | null) => hm(iso) || "—";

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

function dayHeading(day: string, today: string) {
  const label = formatDayMonth(day);
  if (day === today) return `Сегодня, ${label}`;
  if (day === addDays(today, -1)) return `Вчера, ${label}`;
  return label;
}

function PriorityIcon({ id }: { id: keyof typeof MAIL_PRIORITY }) {
  if (id === "high") return <Flag className="h-3.5 w-3.5" aria-hidden="true" />;
  if (id === "reply") return <Zap className="h-3.5 w-3.5" aria-hidden="true" />;
  return <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />;
}

export function GoogleMailList() {
  const q = useSynced();
  const qc = useQueryClient();
  const sync = useServerFn(syncNow);
  const { open: openQuick } = useQuickAdd();
  const [only, setOnly] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [starred, setStarred] = useState<Record<string, boolean>>({});
  const [menuId, setMenuId] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: () => sync(),
    onSuccess: (r) => {
      r.mail ? toast.error(`Не всё обновилось: ${r.mail}`) : toast.success("Почта обновлена");
      qc.invalidateQueries();
    },
    onError: () => toast.error("Не удалось обновить почту — проверьте связь и повторите."),
  });
  if (q.isPending) return <p>Загружаю письма…</p>;
  if (q.isError)
    return (
      <p>
        Не удалось загрузить письма.{" "}
        <button type="button" className="font-bold underline" onClick={() => q.refetch()}>
          Повторить
        </button>
      </p>
    );
  const d = q.data;
  const today = todayKey();
  const mailAccounts = d.accounts.filter((a) => a.links.some((l) => l.connector === "google_mail" && l.status !== "disconnected"));
  if (!mailAccounts.length) return null;
  const msgs = d.messages.filter((x) => !only || x.account_id === only);
  const groupMap = new Map<string, typeof msgs>();
  for (const msg of msgs) {
    const day = dayFromIso(msg.received_at);
    const list = groupMap.get(day) ?? [];
    list.push(msg);
    groupMap.set(day, list);
  }
  const groups = [...groupMap.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <section aria-labelledby="inbox-title" className="mb-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-card p-4 sm:p-5">
        <h2 id="inbox-title" className="text-[24px] font-extrabold">
          Последние письма
        </h2>
        <button type="button" className="mb-btn mb-btn-sm bg-paper" disabled={m.isPending} onClick={() => m.mutate()}>
          {m.isPending ? "Обновляю…" : "Обновить сейчас"}
        </button>
        <div className="w-full">
          <AccountSwitch label="Чья почта" accounts={mailAccounts.map((a) => ({ id: a.id, label: a.label }))} value={only} onChange={setOnly} />
          <AccountStatus d={d} connector="google_mail" only={only} />
        </div>
      </div>

      {groups.length ? (
        <div className="mail-feed grid gap-6">
          {groups.map(([day, list]) => (
            <section key={day} aria-labelledby={`mail-day-${day}`}>
              <div className="mail-day-head">
                <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <h3 id={`mail-day-${day}`} className="mail-day-title">
                  {dayHeading(day, today)}
                </h3>
                <span className="mail-day-count">{list.length}</span>
              </div>
              <ul className="mt-3 grid gap-3">
                {list.map((msg) => {
                  const key = `${msg.account_id}:${msg.message_id}`;
                  const open = openId === key;
                  const prio = MAIL_PRIORITY[mailPriority(msg)];
                  const sender = senderLabel(msg.sender);
                  return (
                    <li key={key} className="mail-card" data-unread={msg.unread} data-testid="mail-card" style={{ ["--mail-accent" as string]: prio.accent }}>
                      <div className="mail-card-accent" aria-hidden="true" />
                      <div className="mail-card-body">
                        <div className="mail-card-top">
                          <div className="mail-card-identity">
                            {msg.unread && <span className="mail-unread-dot" aria-label="непрочитано" />}
                            <span className="mail-avatar" aria-hidden="true">
                              {senderInitial(msg.sender)}
                            </span>
                            <div className="min-w-0">
                              <p className="mail-sender">
                                <span className="font-extrabold">{sender}</span>
                                <span className="mail-time">{clock(msg.received_at)}</span>
                              </p>
                              <p className="mail-account-line" data-testid="mail-account">
                                {msg.account}
                              </p>
                            </div>
                          </div>
                          <div className="mail-card-meta">
                            <span className={cn("mail-tag", prio.tagClass)}>
                              <PriorityIcon id={prio.id} />
                              {prio.label}
                            </span>
                            <button
                              type="button"
                              className={cn("mail-icon-btn", starred[key] && "is-on")}
                              aria-pressed={!!starred[key]}
                              aria-label={starred[key] ? "Убрать из избранного" : "В избранное"}
                              onClick={() => setStarred((s) => ({ ...s, [key]: !s[key] }))}
                            >
                              <Star className="h-4 w-4" fill={starred[key] ? "currentColor" : "none"} aria-hidden="true" />
                            </button>
                            <div className="relative">
                              <button
                                type="button"
                                className="mail-icon-btn"
                                aria-label="Ещё"
                                aria-expanded={menuId === key}
                                onClick={() => setMenuId(menuId === key ? null : key)}
                              >
                                <MoreVertical className="h-4 w-4" aria-hidden="true" />
                              </button>
                              {menuId === key && (
                                <div className="mail-menu" role="menu">
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className="mail-menu-item"
                                    onClick={() => {
                                      setOpenId(open ? null : key);
                                      setMenuId(null);
                                    }}
                                  >
                                    {open ? "Скрыть текст" : "Читать здесь"}
                                  </button>
                                  {msg.link && (
                                    <a href={msg.link} target="_blank" rel="noopener noreferrer" role="menuitem" className="mail-menu-item" onClick={() => setMenuId(null)}>
                                      Открыть в Gmail
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <button type="button" className="mail-card-content" onClick={() => setOpenId(open ? null : key)} aria-expanded={open}>
                          <span className={cn("mail-subject", msg.unread && "is-unread")}>{msg.subject}</span>
                          <span className="mail-snippet">{msg.snippet || "Нет превью текста"}</span>
                        </button>

                        <div className="mail-card-actions">
                          {msg.link ? (
                            <a href={msg.link} target="_blank" rel="noopener noreferrer" className="mail-action mail-action-primary">
                              <Reply className="h-4 w-4" aria-hidden="true" />
                              Ответить
                            </a>
                          ) : (
                            <button
                              type="button"
                              className="mail-action mail-action-primary"
                              onClick={() => toast.message("Ответ — в Gmail", { description: "Подключение только на чтение, отправка из кабинета недоступна." })}
                            >
                              <Reply className="h-4 w-4" aria-hidden="true" />
                              Ответить
                            </button>
                          )}
                          <button
                            type="button"
                            className="mail-action"
                            onClick={() =>
                              openQuick({
                                kind: "task",
                                title: msg.subject,
                                due: today,
                                body: `Из письма: ${sender}`,
                              })
                            }
                          >
                            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                            Поставить задачу
                          </button>
                        </div>
                        {open && <MessageBody accountId={msg.account_id} messageId={msg.message_id} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="rounded-[28px] bg-card p-6">За последние 7 дней писем нет.</p>
      )}
    </section>
  );
}
