import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  CalendarDays,
  CheckSquare,
  Filter,
  Mail,
  Megaphone,
  MoreHorizontal,
  Reply,
  Search,
  SquareArrowOutUpRight,
  Star,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getMessageBody, getSynced, prepareDay, syncNow } from "@/lib/cloud.functions";
import { todayKey } from "@/lib/dates";
import {
  MAIL_FILTERS,
  MAIL_KIND_LABEL,
  mailKind,
  primaryActionLabel,
  type MailFilter,
  type MailKind,
} from "@/lib/mail-kind";
import { cn } from "@/lib/utils";
import { AccountSwitch } from "./account-switch";
import { fmtTime } from "./connections";
import { MailCardArt, MailHeroArt } from "./mail-art";
import { useQuickAdd } from "./quick-add";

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

const FILTER_ICON: Record<MailFilter, typeof Mail> = {
  all: Mail,
  reply: Reply,
  action: CheckSquare,
  calendar: CalendarDays,
  news: Megaphone,
};

function mailWhen(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }) ===
    now.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  if (sameDay) {
    return new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Madrid",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(d);
  }
  const yday = new Date(now);
  yday.setDate(yday.getDate() - 1);
  const isYday =
    d.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }) ===
    yday.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  if (isYday) return "Вчера";
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Madrid",
    day: "numeric",
    month: "short",
  }).format(d);
}

function FilterIcon({ id }: { id: MailFilter }) {
  const Icon = FILTER_ICON[id];
  return <Icon className="h-5 w-5" aria-hidden="true" />;
}

export function GoogleMailList() {
  const q = useSynced();
  const qc = useQueryClient();
  const sync = useServerFn(syncNow);
  const { open } = useQuickAdd();
  const [only, setOnly] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<MailFilter>("all");
  const [query, setQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);
  const [stars, setStars] = useState<Record<string, boolean>>({});
  const m = useMutation({
    mutationFn: () => sync(),
    onSuccess: (r) => {
      r.mail ? toast.error(`Не всё обновилось: ${r.mail}`) : toast.success("Почта обновлена");
      qc.invalidateQueries();
    },
    onError: () => toast.error("Не удалось обновить почту — проверьте связь и повторите."),
  });

  if (q.isPending) return <p>Загружаю письма…</p>;
  if (q.isError) {
    return (
      <p>
        Не удалось загрузить письма.{" "}
        <button type="button" className="font-bold underline" onClick={() => q.refetch()}>
          Повторить
        </button>
      </p>
    );
  }

  const d = q.data;
  const mailAccounts = d.accounts.filter((a) =>
    a.links.some((l) => l.connector === "google_mail" && l.status !== "disconnected"),
  );
  if (!mailAccounts.length) return null;

  const msgs = d.messages.filter((x) => !only || x.account_id === only);
  const classified = msgs.map((msg) => ({
    msg,
    kind: mailKind(msg.subject, msg.snippet ?? "") as MailKind,
    key: `${msg.account_id}:${msg.message_id}`,
  }));
  const counts: Record<MailFilter, number> = { all: classified.length, reply: 0, action: 0, calendar: 0, news: 0 };
  for (const row of classified) {
    if (row.kind === "other") continue;
    counts[row.kind] += 1;
  }

  const qLower = query.trim().toLowerCase();
  const visible = classified.filter((row) => {
    if (filter !== "all" && row.kind !== filter) return false;
    if (!qLower) return true;
    const hay = `${row.msg.subject} ${row.msg.sender} ${row.msg.snippet ?? ""}`.toLowerCase();
    return hay.includes(qLower);
  });

  return (
    <section aria-labelledby="inbox-title" className="mail-board" data-testid="mail-board">
      <header className="mail-hero">
        <div className="mail-hero-copy min-w-0">
          <div className="mail-hero-title-row">
            <h1 id="inbox-title" className="mail-hero-title">
              Почта
            </h1>
            <span className="mail-count-pill">{classified.length}</span>
          </div>
          <p className="mail-hero-sub">Письма, новости и задачи в одном месте</p>
          <div className="mail-hero-tools">
            <button
              type="button"
              className="mail-icon-btn"
              aria-pressed={showSearch}
              aria-label="Поиск писем"
              onClick={() => setShowSearch((v) => !v)}
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="mail-icon-btn"
              aria-pressed={showAccounts}
              aria-label="Фильтр аккаунтов"
              onClick={() => setShowAccounts((v) => !v)}
            >
              <Filter className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="mb-btn mb-btn-sm bg-paper"
              disabled={m.isPending}
              onClick={() => m.mutate()}
            >
              {m.isPending ? "Обновляю…" : "Обновить сейчас"}
            </button>
          </div>
        </div>
        <MailHeroArt className="mail-hero-art" />
      </header>

      {showSearch && (
        <label className="mail-search">
          <span className="sr-only">Найти письмо</span>
          <input
            className="mb-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Тема, отправитель или текст…"
          />
        </label>
      )}

      {showAccounts && (
        <div className="mail-accounts">
          <AccountSwitch
            label="Чья почта"
            accounts={mailAccounts.map((a) => ({ id: a.id, label: a.label }))}
            value={only}
            onChange={setOnly}
          />
          <AccountStatus d={d} connector="google_mail" only={only} />
        </div>
      )}

      <div className="mail-filters" role="tablist" aria-label="Разделы почты">
        {MAIL_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={cn("mail-filter", active && "mail-filter-active", `mail-filter-${f.id}`)}
              onClick={() => setFilter(f.id)}
            >
              <FilterIcon id={f.id} />
              <span className="mail-filter-label">{f.label}</span>
              <span className="mail-filter-count">{counts[f.id]}</span>
            </button>
          );
        })}
      </div>

      <div className="mail-section-head">
        <h2 className="mail-section-title">
          <span className="mail-section-mark">Важное</span> сейчас
        </h2>
      </div>

      {visible.length ? (
        <ul className="mail-cards">
          {visible.map(({ msg, kind, key }) => {
            const openBody = openId === key;
            const starred = !!stars[key];
            const primary = primaryActionLabel(kind);
            return (
              <li
                key={key}
                className={cn("mail-card", `mail-card-${kind}`, msg.unread && "mail-card-unread")}
                data-unread={msg.unread}
              >
                <div className="mail-card-top">
                  <div className="mail-card-meta min-w-0">
                    <span className="mail-avatar" aria-hidden="true">
                      {senderLabel(msg.sender).slice(0, 1).toUpperCase() || "✉"}
                    </span>
                    <div className="min-w-0">
                      <p className="mail-card-from">
                        <span data-testid="mail-account">{msg.account || "Gmail"}</span>
                        <span className="mail-dot">·</span>
                        <span>{senderLabel(msg.sender)}</span>
                        <span className="mail-dot">·</span>
                        <time dateTime={msg.received_at ?? undefined}>{mailWhen(msg.received_at)}</time>
                      </p>
                    </div>
                  </div>
                  <div className="mail-card-tags">
                    <span className={cn("mail-kind-pill", `mail-kind-${kind}`)}>{MAIL_KIND_LABEL[kind]}</span>
                    <button
                      type="button"
                      className={cn("mail-star", starred && "mail-star-on")}
                      aria-pressed={starred}
                      aria-label={starred ? "Убрать из избранного" : "В избранное"}
                      onClick={() => setStars((s) => ({ ...s, [key]: !s[key] }))}
                    >
                      <Star className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mail-card-body">
                  <div className="mail-card-copy min-w-0">
                    <h3 className={cn("mail-card-subject", msg.unread && "font-extrabold")}>{msg.subject}</h3>
                    <p className="mail-card-snippet">{msg.snippet || "Без текста превью"}</p>
                  </div>
                  <MailCardArt kind={kind} className="mail-card-art" />
                </div>

                <div className="mail-card-actions">
                  {kind === "calendar" ? (
                    <button
                      type="button"
                      className="mail-btn mail-btn-primary"
                      onClick={() => open({ kind: "event" })}
                    >
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      {primary}
                    </button>
                  ) : msg.link ? (
                    <a
                      href={msg.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mail-btn mail-btn-primary"
                    >
                      {kind === "reply" ? (
                        <Reply className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <SquareArrowOutUpRight className="h-4 w-4" aria-hidden="true" />
                      )}
                      {primary}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="mail-btn mail-btn-primary"
                      aria-expanded={openBody}
                      onClick={() => setOpenId(openBody ? null : key)}
                    >
                      {primary}
                    </button>
                  )}
                  <button type="button" className="mail-btn" onClick={() => open({ kind: "task" })}>
                    <CheckSquare className="h-4 w-4" aria-hidden="true" />
                    Задача
                  </button>
                  {kind !== "calendar" && (
                    <button type="button" className="mail-btn" onClick={() => open({ kind: "event" })}>
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      В календарь
                    </button>
                  )}
                  <button
                    type="button"
                    className="mail-more"
                    aria-expanded={openBody}
                    aria-label={openBody ? "Скрыть письмо" : "Читать письмо"}
                    onClick={() => setOpenId(openBody ? null : key)}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
                {openBody && <MessageBody accountId={msg.account_id} messageId={msg.message_id} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mail-empty">За последние 7 дней писем нет.</p>
      )}
    </section>
  );
}
