import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { pageHead } from "@/lib/head";
import { useView } from "@/lib/store";
import { dayRhythm } from "@/lib/rhythm";
import { addDays, formatLong, isValidKey, parseKey } from "@/lib/dates";
import { useEvents } from "@/lib/use-events";
import { EventCard } from "@/components/mb/event-card";
import { WeatherStrip } from "@/components/mb/weather";
import { KidsToday } from "@/components/mb/kids-today";
import { useQuickAdd } from "@/components/mb/quick-add";
import { TaskCard } from "@/components/mb/task-card";
import { DayPulse } from "@/components/mb/day-pulse";
import { SproutBody, SproutFace } from "@/components/mb/sprout";
import { SectionRail } from "@/components/mb/section-rail";
import { GoogleToday, useSynced } from "@/components/mb/google-data";

export const Route = createFileRoute("/_authenticated/")({
  validateSearch: (s: Record<string, unknown>): { day?: string } => (typeof s["day"] === "string" && isValidKey(s["day"]) ? { day: s["day"] } : {}),
  head: () => pageHead("Сегодня", "Ваш день в MindBloom: расписание, задачи, заметки и разделы."),
  component: Today,
});

function Today() {
  const v = useView();
  const { open } = useQuickAdd();
  const r = dayRhythm(v.events, v.tasks, v.today);
  const left = r.tasksTotal - r.tasksDone;
  const { y, m } = parseKey(v.today);
  const monthPrefix = `${y}-${String(m).padStart(2, "0")}`;
  const listed = [...v.tasks.filter((t) => !t.done), ...v.tasks.filter((t) => t.done)].slice(0, 6);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = search.day ?? v.today;
  const tomorrow = addDays(v.today, 1);
  const setDay = (d: string) => navigate({ search: d === v.today ? {} : { day: d }, replace: true });
  const { events, calConnected, error, loading, notLoaded } = useEvents(day, day);
  const synced = useSynced();
  const mail = synced.data?.status.find(s => s.connector_id === "google_mail");
  const mailStatus = synced.isPending ? "Проверяю…" : synced.isError ? "Не удалось проверить" : mail?.status === "connected" ? "Подключена" : mail?.status === "error" || mail?.status === "reconnect" ? "Проверьте доступ" : "Не подключена";
  const nowHm = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const featured = (day === v.today ? events.find((e) => e.start && (e.end ?? e.start) >= nowHm) : undefined) ?? events.find((e) => e.start) ?? events[0];
  const dayTitle = day === v.today ? "События сегодня" : day === tomorrow ? "События завтра" : "События дня";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h1 className="mb-display text-[32px] leading-tight md:text-[46px]">Привет, {v.settings.name || "Елена"}</h1>
          <p className="mt-1 text-[17px] font-medium md:text-[20px]">
            Сегодня, <time dateTime={v.today}>{formatLong(v.today)}</time>
          </p>
        </div>
        <button type="button" onClick={() => open()} className="mb-btn mb-btn-lg mb-btn-primary hidden md:inline-flex">
          <Plus className="h-6 w-6" aria-hidden="true" /> Записать
        </button>
      </header>

      <DayPulse
        day={day}
        eventsCount={events.length}
        mailStatus={mailStatus}
        weatherHint={v.settings.city ? `Погода · ${v.settings.city}` : "Погода рядом"}
      />

      <WeatherStrip city={v.settings.city} day={day} today={v.today} />

      <section aria-labelledby="events-title" className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <div className="mb-hero relative min-h-[230px] text-ink md:min-h-[210px]">
          <SproutBody className="absolute inset-0 h-full w-full" />
          <SproutFace className="pointer-events-none absolute right-2 top-[-12%] w-[38%] max-w-[300px] sm:top-[-16%] sm:w-[34%] lg:w-[26%]" />
          <div className="relative z-10 flex h-full min-h-[230px] flex-col justify-end gap-3 p-6 pt-32 sm:pt-6 md:min-h-[210px] md:p-8">
            <div>
              <h2 id="events-title" className="text-[34px] font-extrabold leading-none md:text-[46px]">{dayTitle}</h2>
              <p className="mt-2 text-[17px] font-semibold" data-testid="rhythm-events">{events.length ? `Событий: ${events.length}` : "Событий нет"} · <time dateTime={day}>{formatLong(day)}</time></p>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Выбор дня">
              <button type="button" aria-pressed={day === v.today} onClick={() => setDay(v.today)} className={day === v.today ? "mb-btn mb-btn-sm mb-btn-primary" : "mb-btn mb-btn-sm bg-card"}>Сегодня</button>
              <button type="button" aria-pressed={day === tomorrow} onClick={() => setDay(tomorrow)} className={day === tomorrow ? "mb-btn mb-btn-sm mb-btn-primary" : "mb-btn mb-btn-sm bg-card"}>Завтра</button>
              <label className="flex min-w-0 max-w-full items-center gap-2 text-[15px] font-bold">
                <span className="sr-only">Выбрать дату</span>
                <input type="date" value={day} onChange={(e) => isValidKey(e.target.value) && setDay(e.target.value)} className="mb-input h-auto min-h-11 min-w-0 max-w-full w-auto bg-card py-0" />
              </label>
            </div>
          </div>
        </div>
        {loading && <p className="text-[15px]">Загружаю события Google…</p>}
        {error && <p className="text-[15px] text-destructive">{error}</p>}
        {events.length ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
            {featured && <div className="lg:col-span-2"><EventCard e={featured} featured index={0} /></div>}
            {events.filter((e) => e !== featured).map((e, i) => <EventCard key={e.key} e={e} index={i + 1} />)}
          </div>
        ) : (
          <div className="rounded-[28px] bg-card p-6">
            <p className="text-[22px] font-bold">На этот день событий нет</p>
            <p className="mt-1 text-muted-foreground">{calConnected ? (notLoaded ? "В MindBloom событий нет; события Google за этот день ещё не загружены." : "Ни в MindBloom, ни в Google Календаре.") : "В MindBloom событий нет. Google Календарь пока не подключён."}</p>
            <button type="button" onClick={() => open({ kind: "event", date: day })} className="mb-btn mb-btn-primary mt-4">Добавить событие</button>
          </div>
        )}
      </section>

      <KidsToday day={day} />

      <div className="grid gap-6 lg:grid-cols-12">
        <section aria-labelledby="tasks-title" className="min-w-0 rounded-[28px] bg-card p-6 md:p-7 lg:col-span-12">
          <div className="mb-5 grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <h2 id="tasks-title" className="min-w-0 break-words text-[28px] font-extrabold">Задачи на сегодня</h2>
            <Link to="/tasks" className="min-w-0 break-words font-bold underline decoration-2 underline-offset-4">Все задачи</Link>
          </div>
          {listed.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {listed.map((t, i) => <TaskCard key={t.id} task={t} today={v.today} index={i} />)}
            </div>
          ) : (
            <div className="rounded-3xl bg-paper p-6">
              <p className="text-[22px] font-bold">Список чист</p>
              <button type="button" onClick={() => open({ kind: "task" })} className="mb-btn mb-btn-primary mt-4">Новая задача</button>
            </div>
          )}
        </section>
      </div>
      {v.settings.demo && <p className="rounded-2xl bg-paper px-4 py-3 text-[15px] font-semibold">Включен пример: часть записей вымышлена и помечена «пример».</p>}

      <GoogleToday />

      <SectionRail f={{ eventsToday: r.eventsCount, tasksLeft: left, notes: v.notes.length, trips: v.trips.length, monthEvents: v.events.filter((e) => e.date.startsWith(monthPrefix)).length, mailStatus }} />

    </div>
  );
}
