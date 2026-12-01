import { useQuery } from "@tanstack/react-query";
import { fetchWeather } from "@/lib/weather-client";
import { HORIZON_DAYS, sky, SKY_LABEL, type Slot } from "@/lib/weather";
import { addDays } from "@/lib/dates";
import { WeatherArt } from "./event-art";
import { fmtTime } from "./connections";

function SlotCard({ title, s }: { title: string; s: Slot }) {
  if (!s) return <div className="rounded-[24px] bg-card p-4"><p className="text-[17px] font-bold">{title}</p><p className="mt-1 text-[15px]">Нет данных прогноза на эти часы</p></div>;
  const k = sky(s.code);
  return (
    <div className="flex min-w-0 flex-wrap items-stretch overflow-hidden rounded-[24px] bg-card text-ink" data-testid="weather-slot">
      <div className="min-w-0 flex-[1_1_180px] p-4">
        <p className="text-[15px] font-bold">{title} · {String(s.from).padStart(2, "0")}–{s.to}</p>
        <p className="mt-1 flex flex-wrap text-[34px] font-extrabold leading-none">{s.tMin === s.tMax ? <span className="whitespace-nowrap">{s.tMax}°</span> : <><span className="whitespace-nowrap">{s.tMin}…</span><span className="whitespace-nowrap">{s.tMax}°</span></>}</p>
        <p className="mt-1 text-[15px] font-semibold">{SKY_LABEL[k]} · осадки {s.prob === null ? "—" : `${s.prob}%`}{s.precip ? `, ${s.precip} мм` : ""}</p>
      </div>
      <WeatherArt sky={k} className="ml-auto w-[110px] shrink-0 self-end" />
    </div>
  );
}

export function WeatherStrip({ city, day, today }: { city: string; day: string; today: string }) {
  const tooFar = day > addDays(today, HORIZON_DAYS - 1);
  const tooOld = day < today;
  const q = useQuery({ queryKey: ["weather", city, day], queryFn: () => fetchWeather(city, day), enabled: !!city && !tooFar && !tooOld, staleTime: 30 * 60_000 });
  const place = q.data?.ok ? q.data.place : city || "город не выбран";
  return (
    <section aria-labelledby="weather-title" className="relative overflow-hidden rounded-[28px] bg-skyblue p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-ink/60">Настроение дня</p>
          <h2 id="weather-title" className="text-[22px] font-extrabold md:text-[26px]">Погода · {place}</h2>
        </div>
      </div>
      {!city ? <p>Укажите город в настройках.</p>
        : tooFar ? <p>Прогноз доступен только на {HORIZON_DAYS} дней вперёд — для этой даты его пока нет.</p>
        : tooOld ? <p>Для прошедших дней прогноз не показываем.</p>
        : q.isFetching && !q.data?.ok ? <p>Загружаю прогноз…</p>
        : !q.data?.ok ? <p className="text-destructive">{q.data?.error ?? "Не удалось получить прогноз"} · <button type="button" className="font-bold underline" onClick={() => q.refetch()}>Повторить</button></p>
        : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <SlotCard title="День" s={q.data.day} />
              <SlotCard title="Вечер" s={q.data.evening} />
            </div>
            <p className="mt-2 text-[14px]">Источник: Open-Meteo, время Europe/Madrid · обновлено {fmtTime(q.data.fetchedAt)}</p>
          </>
        )}
    </section>
  );
}

