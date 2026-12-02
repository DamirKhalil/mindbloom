import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { pageHead } from "@/lib/head";
import { useView } from "@/lib/store";
import { WEEKDAYS, addDays, addMonths, formatLong, isValidKey, makeKey, monthGrid, monthName, overlaps, parseKey } from "@/lib/dates";
import { ChatGptDictate } from "@/components/mb/chatgpt-dictate";
import { PageHeader } from "@/components/mb/ui";
import { useQuickAdd } from "@/components/mb/quick-add";
import { EventCard } from "@/components/mb/event-card";
import { useEvents } from "@/lib/use-events";
import { AccountSwitch } from "@/components/mb/account-switch";
import { GoogleEventButton } from "@/components/mb/google-event-dialog";
import { eventKind } from "@/lib/event-kind";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SchoolCalendar } from "@/components/mb/school-calendar";
import { rmsiNoSchool } from "@/lib/rmsi-calendar";

const DOT: Record<string, string> = {
  study: "var(--lilac)",
  meeting: "var(--rose)",
  trip: "var(--skyblue)",
  health: "var(--paper)",
  sport: "var(--chartreuse)",
  family: "var(--rose)",
  other: "var(--apricot)",
};

type CalSearch = { view?: "day" | "month" | "school"; date?: string };

export const Route = createFileRoute("/_authenticated/calendar")({
  validateSearch: (s: Record<string, unknown>): CalSearch => {
    const out: CalSearch = {};
    if (s["view"] === "day" || s["view"] === "month" || s["view"] === "school") out.view = s["view"];
    if (typeof s["date"] === "string" && isValidKey(s["date"])) out.date = s["date"];
    return out;
  },
  head: () => pageHead("Календарь", "День, месяц и школьный календарь RMSI."),
  component: CalendarPage,
});

function CalendarPage() {
  const v = useView();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { open } = useQuickAdd();
  const view = search.view ?? "month";
  const selected = search.date ?? v.today;
  const { y, m } = parseKey(selected);
  const go = (patch: CalSearch) => navigate({ search: (p) => ({ ...p, ...patch }) });
  const shiftMonth = (n: number) => {
    const t = addMonths(y, m, n);
    go({ date: makeKey(t.y, t.m, 1) });
  };
  const grid = monthGrid(y, m);
  const [only, setOnly] = useState<string | null>(null);
  const { accounts, events: all, calConnected, connectionLoading, clientReady, error, loading, notLoaded, retry } = useEvents(grid[0] ?? selected, grid.at(-1) ?? selected, only);
  const dayEvents = (k: string) => all.filter((e) => e.date === k);
  const dayHolidays = (k: string) => v.holidays.filter((h) => overlaps(k, h.start, h.end));
  const selEvents = dayEvents(selected);
  const selHol = dayHolidays(selected);

  return (
    <div>
      <PageHeader
        kicker="Календарь"
        title={view === "school" ? "Школьный календарь" : view === "month" ? `${monthName(y, m)} ${y}` : formatLong(selected)}
      >
        <div role="tablist" aria-label="Вид календаря" className="flex flex-wrap gap-2">
          {(
            [
              ["day", "День"],
              ["month", "Месяц"],
              ["school", "Школьный календарь"],
            ] as const
          ).map(([k, label]) => (
            <Button
              variant="secondary"
              key={k}
              role="tab"
              aria-selected={view === k}
              type="button"
              onClick={() => go({ view: k })}
              className={cn("mb-btn mb-btn-sm h-auto shadow-none", view === k ? "bg-bloom text-primary-foreground" : "")}
            >
              {label}
            </Button>
          ))}
        </div>
        {view !== "school" && (
          <Button type="button" onClick={() => open({ kind: "event", date: selected })} className="mb-btn mb-btn-sm mb-btn-primary h-auto whitespace-normal shadow-none">
            <Plus className="h-5 w-5" aria-hidden="true" /> Событие
          </Button>
        )}
      </PageHeader>

      {view === "school" ? (
        <SchoolCalendar today={v.today} selected={selected} onSelect={(date) => go({ date, view: "school" })} />
      ) : (
      <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button variant="secondary" type="button" className="mb-btn mb-icon-btn mb-btn-sm h-auto w-12 shadow-none" aria-label={view === "month" ? "Предыдущий месяц" : "Предыдущий день"} onClick={() => (view === "month" ? shiftMonth(-1) : go({ date: addDays(selected, -1) }))}>
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Button variant="secondary" type="button" className="mb-btn mb-icon-btn mb-btn-sm h-auto w-12 shadow-none" aria-label={view === "month" ? "Следующий месяц" : "Следующий день"} onClick={() => (view === "month" ? shiftMonth(1) : go({ date: addDays(selected, 1) }))}>
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto shadow-none" onClick={() => go({ date: v.today })}>
          Сегодня
        </Button>
      </div>

      <div className={cn("grid min-w-0 gap-5", view === "month" && "xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]")}>
        {view === "month" && (
          <section aria-label="Сетка месяца" className="min-w-0 border-y border-line py-3">
            <div className="grid grid-cols-7 text-center text-[14px] font-extrabold uppercase text-muted-foreground" aria-hidden="true">
              {WEEKDAYS.map((d) => (
                <span key={d} className="py-2">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {grid.map((k) => {
                const inMonth = parseKey(k).m === m;
                const evs = dayEvents(k);
                const hol = dayHolidays(k).length > 0 || !!rmsiNoSchool(k);
                const isSel = k === selected;
                const isToday = k === v.today;
                return (
                  <Button variant="ghost"
                    key={k}
                    type="button"
                    onClick={() => go({ date: k })}
                    aria-pressed={isSel}
                    aria-label={`${formatLong(k)}${isToday ? ", сегодня" : ""}${evs.length ? `, событий: ${evs.length}` : ""}${hol ? ", школьные выходные" : ""}`}
                    className={cn(
                      "relative flex h-auto min-w-0 min-h-[48px] flex-col items-start justify-start gap-0 rounded-lg border-2 p-0.5 text-left shadow-none md:min-h-[96px] md:p-2",
                      inMonth ? "border-ink/15" : "border-transparent text-muted-foreground/60",
                      hol && "mb-stripes",
                      isSel && "border-transparent! bg-plum text-cream",
                    )}
                  >
                    <span className={cn("grid h-7 w-7 place-items-center rounded-full text-sm font-extrabold", isToday && "bg-apricot text-ink")}>{parseKey(k).d}</span>
                    <span className="cal-day-dots md:hidden" aria-hidden="true">
                      {evs.slice(0, 3).map((e) => (
                        <span key={e.key} className="cal-day-dot" style={{ background: isSel ? "var(--chartreuse)" : DOT[eventKind(e.title)] }} />
                      ))}
                    </span>
                    <span className="mt-auto hidden w-full gap-0.5 md:grid">
                      {evs.slice(0, 2).map((e) => (
                        <span key={e.key} className="truncate rounded-md bg-ink px-1 text-[13px] font-bold text-milk">{e.title}</span>
                      ))}
                      {evs.length > 2 && <span className="text-[13px] font-bold">+{evs.length - 2}</span>}
                    </span>
                    {evs.length > 0 && <span className={cn("absolute bottom-1 right-1 hidden h-5 min-w-5 place-items-center rounded-full px-1 text-[12px] font-extrabold sm:grid md:hidden", isSel ? "bg-chartreuse text-ink" : "bg-apricot text-ink")} aria-hidden="true">{evs.length}</span>}
                  </Button>
                );
              })}
            </div>
          </section>
        )}

        <section aria-labelledby="sel-title" className="min-w-0 self-start" data-testid="day-panel">
          {loading && <p className="mb-3 text-[15px] font-bold">Загружаю события Google за этот месяц…</p>}
          {error && <p role="alert" className="mb-3 text-[15px] text-destructive">{error} <Button variant="link" type="button" className="h-auto min-h-11 whitespace-normal px-0 font-bold" onClick={retry}>Повторить</Button></p>}
          {!loading && !error && notLoaded && <p className="mb-3 text-[15px] font-bold">События Google за этот период ещё не загружены.</p>}
          {connectionLoading && <p className="mb-3 text-[14px] text-muted-foreground">Проверяю подключение Google…</p>}
          {!connectionLoading && !calConnected && !error && <p className="mb-3 text-[14px] text-muted-foreground">{clientReady ? "Google Календарь не подключён" : "Google Календарь ожидает настройки клиента"} — показаны записи MindBloom из вашего аккаунта.</p>}
          {calConnected && <div className="mb-3 flex flex-wrap items-center gap-2"><AccountSwitch label="Чьи события Google" accounts={accounts} value={only} onChange={setOnly} /><GoogleEventButton date={selected} /></div>}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line pb-3">
          <div className="min-w-0"><h2 id="sel-title" className="text-[20px] font-bold leading-snug break-words">{view === "month" ? formatLong(selected) : "События дня"}</h2><p className="text-[14px] text-muted-foreground">Событий: {selEvents.length}</p></div>
          <Button variant="secondary" size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label="Добавить событие на выбранную дату" title="Добавить событие" onClick={() => open({ kind: "event", date: selected })}><Plus aria-hidden="true" /></Button>
          </div>
          {rmsiNoSchool(selected) && (
            <p className="mt-3 rounded-2xl border border-line bg-skyblue/40 px-3 py-2 text-sm font-bold">
              RMSI: {rmsiNoSchool(selected)!.title}
            </p>
          )}
          {selHol.map((h) => (
            <p key={h.id} className="mt-3 rounded-2xl border border-line bg-rose px-3 py-2 text-sm font-bold">Школьные выходные: {h.title}</p>
          ))}
          <div className="mt-4">
            {selEvents.length ? (
              <ol className="grid min-w-0 gap-3">{selEvents.map((e, i) => <li className="min-w-0" key={e.key}><EventCard e={e} index={i} /></li>)}</ol>
            ) : (
              <div className="py-2">
                <p className="text-muted-foreground">{calConnected && (notLoaded || loading || error) ? "Записей MindBloom нет; события Google за этот день пока не загружены." : "В этот день ничего не запланировано."}</p>
              </div>
            )}
          </div>
          {!selEvents.length && <Button type="button" onClick={() => open({ kind: "event", date: selected })} className="mb-btn mt-4 h-auto w-full whitespace-normal mb-btn-primary shadow-none">
            <Plus className="h-5 w-5" aria-hidden="true" /> Добавить на эту дату
          </Button>}
        </section>
      </div>
      <div className="mt-6"><ChatGptDictate kind="event" /></div>
      </>
      )}
    </div>
  );
}
