// Pure helpers for weather aggregation (tested). Data comes from Open-Meteo hourly forecast in Europe/Madrid.
export type Hour = { time: string; temp: number | null; prob: number | null; precip: number | null; code: number | null };
export type Slot = { from: number; to: number; tMin: number; tMax: number; prob: number | null; precip: number; code: number } | null;

export const HORIZON_DAYS = 16;

/** Aggregates hours whose local hour is in [from, to]. Null when the forecast has no usable hours. */
export function slot(hours: Hour[], from: number, to: number): Slot {
  const hs = hours.filter((h) => { const hh = Number(h.time.slice(11, 13)); return hh >= from && hh <= to && h.temp !== null; });
  if (!hs.length) return null;
  const temps = hs.map((h) => h.temp!);
  const probs = hs.map((h) => h.prob).filter((p): p is number => p !== null);
  const codes = hs.map((h) => h.code ?? 0);
  return {
    from, to,
    tMin: Math.round(Math.min(...temps)),
    tMax: Math.round(Math.max(...temps)),
    prob: probs.length ? Math.max(...probs) : null,
    precip: Math.round(hs.reduce((s, h) => s + (h.precip ?? 0), 0) * 10) / 10,
    code: Math.max(...codes), // worst condition in the window
  };
}

export type Sky = "clear" | "cloud" | "fog" | "rain" | "snow" | "storm";
export function sky(code: number): Sky {
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 51) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code >= 2) return "cloud";
  return "clear";
}
export const SKY_LABEL: Record<Sky, string> = { clear: "Ясно", cloud: "Облачно", fog: "Туман", rain: "Дождь", snow: "Снег", storm: "Гроза" };
