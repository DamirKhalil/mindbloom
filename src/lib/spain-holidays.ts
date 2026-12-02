// Spain / Catalonia holiday posters for the Holidays section. Dates are Europe/Madrid day keys.
export type HolidayTheme =
  | "diada"
  | "espana"
  | "navidad"
  | "ano"
  | "reyes"
  | "merce"
  | "joan"
  | "trabajo"
  | "constitucion"
  | "inmaculada"
  | "carnaval"
  | "santa"
  | "generic";

export type CatalogHoliday = {
  id: string;
  title: string;
  start: string;
  end: string;
  blurb: string;
  theme: HolidayTheme;
  kind: "year" | "school";
};

/** Curated posters — cultural blurbs, not encyclopedia lines. */
export const SPAIN_HOLIDAYS: CatalogHoliday[] = [
  {
    id: "cat-diada",
    title: "Национальный день Каталонии",
    start: "2026-09-11",
    end: "2026-09-11",
    blurb: "День памяти Барселоны: Senyera на балконах, цветы у Казанова и вечерние концерты по городу.",
    theme: "diada",
    kind: "year",
  },
  {
    id: "es-hispanidad",
    title: "Национальный день Испании",
    start: "2026-10-12",
    end: "2026-10-12",
    blurb: "Парад в Мадриде, флаги на фасадах и семейные обеды с долгими тостами по всей стране.",
    theme: "espana",
    kind: "year",
  },
  {
    id: "es-navidad",
    title: "Рождество",
    start: "2026-12-25",
    end: "2026-12-25",
    blurb: "Ужин с turrón, belén в гостиной и поздний звон колоколов после полуночи.",
    theme: "navidad",
    kind: "year",
  },
  {
    id: "es-ano",
    title: "Новый год",
    start: "2027-01-01",
    end: "2027-01-01",
    blurb: "Двенадцать виноградин под бой часов на Plaça Catalunya — по одной на каждый месяц.",
    theme: "ano",
    kind: "year",
  },
  {
    id: "es-reyes",
    title: "День волхвов",
    start: "2027-01-06",
    end: "2027-01-06",
    blurb: "Кавалькада вечером 5 января, сладкий Roscón и подарки утром 6-го.",
    theme: "reyes",
    kind: "year",
  },
  {
    id: "cat-merce",
    title: "La Mercè",
    start: "2026-09-24",
    end: "2026-09-24",
    blurb: "Праздник Барселоны: великаны на улицах, огненные бега и бесплатные концерты до ночи.",
    theme: "merce",
    kind: "year",
  },
  {
    id: "es-constitucion",
    title: "День Конституции",
    start: "2026-12-06",
    end: "2026-12-06",
    blurb: "Выходной для многих: музеи с особым режимом и спокойные прогулки по центру.",
    theme: "constitucion",
    kind: "year",
  },
  {
    id: "es-inmaculada",
    title: "Непорочное зачатие",
    start: "2026-12-08",
    end: "2026-12-08",
    blurb: "Предрождественский выходной: ярмарки, витрины и первые огоньки на площадях.",
    theme: "inmaculada",
    kind: "year",
  },
  {
    id: "es-trabajo",
    title: "День труда",
    start: "2027-05-01",
    end: "2027-05-01",
    blurb: "Демонстрации и пикники; многие уезжают к морю на длинные майские выходные.",
    theme: "trabajo",
    kind: "year",
  },
  {
    id: "cat-joan",
    title: "Сан Жоан",
    start: "2027-06-24",
    end: "2027-06-24",
    blurb: "Костры на пляже, фейерверки и сладкая coca — ночь, когда лето официально начинается.",
    theme: "joan",
    kind: "year",
  },
  {
    id: "school-nadal",
    title: "Рождественские каникулы",
    start: "2026-12-21",
    end: "2027-01-07",
    blurb: "Каникулы RMSI: уроков нет, а кружки и семейные планы остаются в силе.",
    theme: "navidad",
    kind: "school",
  },
  {
    id: "school-carnaval",
    title: "Карнавал / неучебные дни",
    start: "2027-02-22",
    end: "2027-02-28",
    blurb: "Карнавальная пауза: костюмы на улицах Грасии и короткие дни без школы.",
    theme: "carnaval",
    kind: "school",
  },
  {
    id: "school-santa",
    title: "Пасхальные каникулы",
    start: "2027-03-20",
    end: "2027-03-29",
    blurb: "Страстная неделя: процессии, тихие улицы в пятницу и семейные поездки.",
    theme: "santa",
    kind: "school",
  },
];

const MONTH_RU = [
  "",
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

export function holidayBadgeParts(start: string, end?: string): { day: string; month: string } {
  const [, m, d] = start.split("-").map(Number);
  if (end && end !== start) {
    const [, m2, d2] = end.split("-").map(Number);
    if (m === m2) return { day: `${d}–${d2}`, month: (MONTH_RU[m ?? 1] ?? "").toUpperCase() };
    return {
      day: `${d}–${d2}`,
      month: `${(MONTH_RU[m ?? 1] ?? "").slice(0, 3)}–${(MONTH_RU[m2 ?? 1] ?? "").slice(0, 3)}`.toUpperCase(),
    };
  }
  return { day: String(d), month: (MONTH_RU[m ?? 1] ?? "").toUpperCase() };
}

export function holidayBadge(start: string, end?: string) {
  const { day, month } = holidayBadgeParts(start, end);
  return `${day} ${month}`.trim();
}

export function themeForTitle(title: string): HolidayTheme {
  const t = title.toLowerCase();
  if (/каталон|diada|национальный день каталон/.test(t)) return "diada";
  if (/испан|hispan|fiesta nacional|национальный день испан/.test(t)) return "espana";
  if (/рождеств|navidad|natal/.test(t)) return "navidad";
  if (/новый год|año nuevo|ano nuevo/.test(t)) return "ano";
  if (/волхв|reyes|reyes/.test(t)) return "reyes";
  if (/merc|мерсе/.test(t)) return "merce";
  if (/жоан|joan|иван/.test(t)) return "joan";
  if (/труд|trabajo|primero de mayo|день труда/.test(t)) return "trabajo";
  if (/конституц/.test(t)) return "constitucion";
  if (/непороч|inmaculada|зачат/.test(t)) return "inmaculada";
  if (/карнавал|carnaval/.test(t)) return "carnaval";
  if (/пасх|santa|semana santa/.test(t)) return "santa";
  return "generic";
}

export function defaultBlurb(title: string, theme: HolidayTheme): string {
  const hit = SPAIN_HOLIDAYS.find((h) => h.theme === theme && theme !== "generic");
  if (hit) return hit.blurb;
  return `${title}: выходной в календаре семьи — хороший повод собраться за длинным столом.`;
}
