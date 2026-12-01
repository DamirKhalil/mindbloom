import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { pageHead } from "@/lib/head";
import { useView } from "@/lib/store";
import { dayRhythm } from "@/lib/rhythm";
import { addDays, formatLong, isValidKey, parseKey } from "@/lib/dates";
import { useEvents } from "@/lib/use-events";
import { WeatherStrip } from "@/components/mb/weather";
import { KidsToday } from "@/components/mb/kids-today";
import { useQuickAdd } from "@/components/mb/quick-add";
import { KindDayBoard } from "@/components/mb/kind-day";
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
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = search.day ?? v.today;
  const tomorrow = addDays(v.today, 1);
  const setDay = (d: string) => navigate({ search: d === v.today ? {} : { day: d }, replace: true });
  const { events, calConnected, error, loading, notLoaded } = useEvents(day, day);
  const synced = useSynced();
  const mail = synced.data?.status.find(s => s.connector_id === "google_mail");
  const mailStatus = synced.isPending ? "Проверяю…" : synced.isError ? "Не удалось проверить" : mail?.status === "connected" ? "Подключена" : mail?.status === "error" || mail?.status === "reconnect" ? "Проверьте доступ" : "Не подключена";
  const dayTitle = day === v.today ? "День по разделам" : day === tomorrow ? "Завтра по разделам" : "День по разделам";
  const dayTasks = v.tasks.filter((t) => (t.due ? t.due === day || (day === v.today && !t.done && t.due < v.today) : day === v.today));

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
        {!loading && !error && !events.length && !dayTasks.length && (
          <p className="text-[15px] text-muted-foreground">
            {calConnected
              ? notLoaded
                ? "События Google за этот день ещё не загружены."
                : "Пока пусто — ни дел, ни событий."
              : "Пока пусто. Google Календарь можно подключить в настройках."}
          </p>
        )}
        <KindDayBoard events={events} tasks={dayTasks} day={day} today={v.today} />
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/tasks" className="font-bold underline decoration-2 underline-offset-4">
            Все задачи
          </Link>
          <button type="button" onClick={() => open({ kind: "event", date: day })} className="mb-btn mb-btn-sm">
            Событие
          </button>
          <button type="button" onClick={() => open({ kind: "task" })} className="mb-btn mb-btn-sm mb-btn-primary">
            Дело
          </button>
        </div>
      </section>

      <KidsToday day={day} />
      {v.settings.demo && <p className="rounded-2xl bg-paper px-4 py-3 text-[15px] font-semibold">Включен пример: часть записей вымышлена и помечена «пример».</p>}

      <GoogleToday />

      <SectionRail f={{ eventsToday: r.eventsCount, tasksLeft: left, notes: v.notes.length, trips: v.trips.length, monthEvents: v.events.filter((e) => e.date.startsWith(monthPrefix)).length, mailStatus }} />

    </div>
  );
}
