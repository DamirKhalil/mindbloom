import { useQuery } from "@tanstack/react-query";
import { fetchWeather } from "@/lib/weather-client";
import { HORIZON_DAYS, sky, SKY_LABEL, type Slot } from "@/lib/weather";
import { addDays } from "@/lib/dates";
import { WeatherArt } from "./event-art";
import { fmtTime } from "./connections";

function SlotCard({ title, s }: { title: string; s: Slot }) {
  if (!s) {
    return (
      <div className="weather-slot">
        <p className="weather-slot-kicker">{title}</p>
        <p className="weather-slot-meta">Нет данных на эти часы</p>
      </div>
    );
  }
  const k = sky(s.code);
  return (
    <div className="weather-slot" data-testid="weather-slot" data-sky={k}>
      <div className="weather-slot-copy min-w-0">
        <p className="weather-slot-kicker">
          {title} · {String(s.from).padStart(2, "0")}–{s.to}
        </p>
        <p className="weather-slot-temp">
          {s.tMin === s.tMax ? (
            <span>{s.tMax}°</span>
          ) : (
            <>
              <span>{s.tMin}…</span>
              <span>{s.tMax}°</span>
            </>
          )}
        </p>
        <p className="weather-slot-meta">
          {SKY_LABEL[k]} · осадки {s.prob === null ? "—" : `${s.prob}%`}
          {s.precip ? `, ${s.precip} мм` : ""}
        </p>
      </div>
      <WeatherArt sky={k} className="weather-slot-art" />
    </div>
  );
}

export function WeatherStrip({ city, day, today }: { city: string; day: string; today: string }) {
  const tooFar = day > addDays(today, HORIZON_DAYS - 1);
  const tooOld = day < today;
  const q = useQuery({
    queryKey: ["weather", city, day],
    queryFn: () => fetchWeather(city, day),
    enabled: !!city && !tooFar && !tooOld,
    staleTime: 30 * 60_000,
  });
  const place = q.data?.ok ? q.data.place : city || "город не выбран";
  return (
    <section aria-labelledby="weather-title" className="weather-board">
      <header className="weather-board-head">
        <p className="weather-kicker">Настроение дня</p>
        <h2 id="weather-title" className="weather-title">
          Погода · {place}
        </h2>
      </header>
      {!city ? (
        <p className="weather-note">Укажите город в настройках.</p>
      ) : tooFar ? (
        <p className="weather-note">Прогноз доступен только на {HORIZON_DAYS} дней вперёд — для этой даты его пока нет.</p>
      ) : tooOld ? (
        <p className="weather-note">Для прошедших дней прогноз не показываем.</p>
      ) : q.isFetching && !q.data?.ok ? (
        <p className="weather-note">Загружаю прогноз…</p>
      ) : !q.data?.ok ? (
        <p className="weather-note text-destructive">
          {q.data?.error ?? "Не удалось получить прогноз"} ·{" "}
          <button type="button" className="font-bold underline" onClick={() => q.refetch()}>
            Повторить
          </button>
        </p>
      ) : (
        <>
          <div className="weather-slots">
            <SlotCard title="День" s={q.data.day} />
            <SlotCard title="Вечер" s={q.data.evening} />
          </div>
          <p className="weather-source">
            Open-Meteo · Europe/Madrid · обновлено {fmtTime(q.data.fetchedAt)}
          </p>
        </>
      )}
    </section>
  );
}
