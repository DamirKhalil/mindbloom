// Rule-based reading of a dictated sentence into an event draft. It never guesses silently:
// every field it could not read is listed in `missing`, and the user always reviews before saving.
import { addDays } from "./dates";

export type DraftAccount = { id: string; label: string };
export type EventDraft = { accountId: string | null; accountHint: string | null; title: string; date: string | null; start: string | null; end: string | null; missing: string[] };

const MONTHS = ["январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];
const WEEKDAYS = ["воскресень", "понедельник", "вторник", "сред", "четверг", "пятниц", "суббот"];
const stem = (s: string) => s.toLowerCase().replace(/ё/g, "е").slice(0, Math.max(3, Math.min(5, s.length - 1)));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pad = (n: number) => String(n).padStart(2, "0");

function dowOf(day: string) { return new Date(`${day}T12:00:00Z`).getUTCDay(); }

export function parseEventDraft(text: string, today: string, accounts: DraftAccount[]): EventDraft {
  let rest = ` ${text.replace(/\s+/g, " ").trim()} `;
  const low = () => rest.toLowerCase().replace(/ё/g, "е");
  const cut = (re: RegExp) => { rest = rest.replace(re, " "); };

  // Account: only an explicit name in the text; nothing is assumed otherwise.
  let accountId: string | null = null, accountHint: string | null = null;
  const hits = accounts.filter((a) => new RegExp(`(^|[^а-яa-z])${esc(stem(a.label))}[а-яa-z]*`, "i").test(low()));
  if (hits.length === 1) {
    accountId = hits[0]!.id; accountHint = hits[0]!.label;
    cut(new RegExp(`(для |у )?${esc(stem(hits[0]!.label))}[а-яёa-z]*`, "i"));
  } else if (hits.length > 1) accountHint = "несколько имён";
  cut(/^\s*(пожалуйста\s+)?(добавь|добавить|запиши|записать|поставь|создай|создать|внеси)(?![а-яёa-z0-9])/i);
  cut(/(?<![а-яёa-z0-9])(в календарь|в календаре|событие|встречу)(?![а-яёa-z0-9])/gi);

  let date: string | null = null;
  const rel: Array<[RegExp, number]> = [[/(?<![а-яёa-z0-9])послезавтра(?![а-яёa-z0-9])/i, 2], [/(?<![а-яёa-z0-9])завтра(?![а-яёa-z0-9])/i, 1], [/(?<![а-яёa-z0-9])сегодня(?![а-яёa-z0-9])/i, 0]];
  for (const [re, n] of rel) if (re.test(rest)) { date = addDays(today, n); cut(re); break; }
  if (!date) {
    const m = low().match(/(?<![а-яёa-z0-9])(\d{1,2})\s+([а-я]+)(?:\s+(\d{4}))?/);
    const mi = m ? MONTHS.findIndex((p) => m[2]!.startsWith(p) && (p !== "ма" || /^ма[яй]/.test(m[2]!))) : -1;
    if (m && mi >= 0) {
      const d = Number(m[1]); let y = m[3] ? Number(m[3]) : Number(today.slice(0, 4));
      let key = `${y}-${pad(mi + 1)}-${pad(d)}`;
      if (!m[3] && key < today) { y += 1; key = `${y}-${pad(mi + 1)}-${pad(d)}`; }
      const check = new Date(`${key}T12:00:00Z`);
      if (check.getUTCDate() === d) date = key;
      cut(new RegExp(`(?<![а-яёa-z0-9])${m[1]}\\s+${m[2]}(\\s+${m[3] ?? ""})?(\\s*года?)?`, "i"));
    } else {
      const m2 = low().match(/(?<![а-яёa-z0-9])(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?![а-яёa-z0-9])/);
      if (m2) {
        const key = `${m2[3] ?? today.slice(0, 4)}-${pad(Number(m2[2]))}-${pad(Number(m2[1]))}`;
        if (new Date(`${key}T12:00:00Z`).getUTCDate() === Number(m2[1])) date = key;
        cut(new RegExp(m2[0].replace(/[./]/g, "\\$&")));
      } else {
        const wd = WEEKDAYS.findIndex((w) => new RegExp(`(?<![а-яёa-z0-9])в?о?\\s*${w}`, "i").test(low()));
        if (wd >= 0) {
          let n = (wd - dowOf(today) + 7) % 7; if (n === 0) n = 7;
          date = addDays(today, n);
          cut(new RegExp(`(?<![а-яёa-z0-9])(в|во)?\\s*${WEEKDAYS[wd]}[а-я]*`, "i"));
        }
      }
    }
  }

  const toHM = (h: number, m: number, part?: string) => {
    if (part && /веч|дня/.test(part) && h < 12) h += 12;
    if (part && /ноч/.test(part) && h === 12) h = 0;
    return h <= 23 && m <= 59 ? `${pad(h)}:${pad(m)}` : null;
  };
  let start: string | null = null, end: string | null = null;
  const range = low().match(/(?<![а-яёa-z0-9])с\s+(\d{1,2})(?:[:.](\d{2}))?\s+до\s+(\d{1,2})(?:[:.](\d{2}))?(?:\s+(утра|дня|вечера|ночи))?/);
  if (range) {
    start = toHM(+range[1]!, +(range[2] ?? 0), range[5]); end = toHM(+range[3]!, +(range[4] ?? 0), range[5]);
    cut(/(?<![а-яёa-z0-9])с\s+\d{1,2}(?:[:.]\d{2})?\s+до\s+\d{1,2}(?:[:.]\d{2})?(?:\s+(утра|дня|вечера|ночи))?/i);
  } else {
    const t = low().match(/(?<![а-яёa-z0-9])(?:в|на)\s+(\d{1,2})(?:[:.](\d{2}))?(?:\s*(?:час[а-я]*))?(?:\s+(утра|дня|вечера|ночи))?/) ?? low().match(/(?<![а-яёa-z0-9])(\d{1,2})[:.](\d{2})(?![а-яёa-z0-9])/);
    if (t) {
      start = toHM(+t[1]!, +(t[2] ?? 0), t[3]);
      cut(new RegExp(t[0].replace(/[.:]/g, "\\$&"), "i"));
    }
  }
  const title = rest.replace(/\s+/g, " ").replace(/^[\s,.:—-]+|[\s,.:—-]+$/g, "").replace(/^(на|в)\s+/i, "");
  const missing: string[] = [];
  if (!accountId) missing.push("account");
  if (!title) missing.push("title");
  if (!date) missing.push("date");
  if (!start) missing.push("start");
  if (!end) missing.push("end");
  return { accountId, accountHint, title: title ? title[0]!.toUpperCase() + title.slice(1) : "", date, start, end, missing };
}
