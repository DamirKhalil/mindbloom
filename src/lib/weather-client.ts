// Browser-side Open-Meteo call (free, keyless, CORS-enabled). Runs from the user's own connection, so the
// shared server egress quota (which returned 429 in production) is not involved. Only the city name is sent.
import { slot, type Hour, type Slot } from "./weather";

export type WeatherResult =
  | { ok: true; place: string; day: Slot; evening: Slot; fetchedAt: string }
  | { ok: false; error: string };

const KNOWN: Record<string, { name: string; lat: number; lon: number }> = {
  "барселона": { name: "Барселона, Испания", lat: 41.3888, lon: 2.159 },
  "barcelona": { name: "Барселона, Испания", lat: 41.3888, lon: 2.159 },
};

export async function fetchWeather(city: string, day: string): Promise<WeatherResult> {
  try {
    let place = KNOWN[city.trim().toLowerCase()];
    if (!place) {
      const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=ru&name=${encodeURIComponent(city.trim())}`);
      if (!g.ok) return { ok: false, error: g.status === 429 ? "Сервис погоды перегружен, попробуйте позже" : `Сервис погоды недоступен (${g.status})` };
      const r = ((await g.json()) as { results?: { name: string; country?: string; latitude: number; longitude: number }[] }).results?.[0];
      if (!r) return { ok: false, error: `Город «${city}» не найден` };
      place = { name: `${r.name}${r.country ? `, ${r.country}` : ""}`, lat: r.latitude, lon: r.longitude };
    }
    const u = new URL("https://api.open-meteo.com/v1/forecast");
    u.search = new URLSearchParams({
      latitude: String(place.lat), longitude: String(place.lon),
      hourly: "temperature_2m,precipitation_probability,precipitation,weather_code",
      timezone: "Europe/Madrid", start_date: day, end_date: day,
    }).toString();
    const f = await fetch(u);
    if (!f.ok) return { ok: false, error: f.status === 400 ? "Эта дата вне горизонта прогноза" : f.status === 429 ? "Сервис погоды перегружен, попробуйте позже" : `Сервис погоды недоступен (${f.status})` };
    const j = (await f.json()) as { hourly: { time: string[]; temperature_2m: (number | null)[]; precipitation_probability: (number | null)[]; precipitation: (number | null)[]; weather_code: (number | null)[] } };
    const hours: Hour[] = j.hourly.time.map((time, i) => ({ time, temp: j.hourly.temperature_2m[i] ?? null, prob: j.hourly.precipitation_probability[i] ?? null, precip: j.hourly.precipitation[i] ?? null, code: j.hourly.weather_code[i] ?? null }));
    return { ok: true, place: place.name, day: slot(hours, 12, 17), evening: slot(hours, 18, 22), fetchedAt: new Date().toISOString() };
  } catch {
    return { ok: false, error: "Не удалось получить прогноз — проверьте интернет" };
  }
}
