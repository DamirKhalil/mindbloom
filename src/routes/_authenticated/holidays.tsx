import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, GraduationCap, Star } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/head";
import { newId, remove, upsert, useView, type Holiday } from "@/lib/store";
import {
  SPAIN_HOLIDAYS,
  defaultBlurb,
  themeForTitle,
  type CatalogHoliday,
} from "@/lib/spain-holidays";
import { Field } from "@/components/mb/ui";
import { Button } from "@/components/ui/button";
import { HolidayCatPeek } from "@/components/mb/holiday-cat";
import { HolidayPoster, type PosterHoliday } from "@/components/mb/holiday-poster";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/holidays")({
  head: () => ({
    ...pageHead("Праздники", "Праздники Испании и Каталонии — плакатный календарь MindBloom."),
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&display=swap",
      },
    ],
  }),
  component: HolidaysPage,
});

type Tab = "year" | "school" | "mine";

const TABS: { id: Tab; label: string; icon: typeof CalendarDays }[] = [
  { id: "year", label: "Праздники года", icon: CalendarDays },
  { id: "school", label: "Школьные даты", icon: GraduationCap },
  { id: "mine", label: "Мои события", icon: Star },
];

function toPoster(h: CatalogHoliday): PosterHoliday {
  return { id: h.id, title: h.title, start: h.start, end: h.end, blurb: h.blurb, theme: h.theme };
}

function userToPoster(h: Holiday): PosterHoliday {
  const theme = themeForTitle(h.title);
  return {
    id: h.id,
    title: h.title,
    start: h.start,
    end: h.end || h.start,
    blurb: defaultBlurb(h.title, theme),
    theme,
    editable: !h.demo,
  };
}

function HolidaysPage() {
  const v = useView();
  const [tab, setTab] = useState<Tab>("year");
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [err, setErr] = useState("");
  const [draftId, setDraftId] = useState(newId);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Holiday | null>(null);

  const mine = [...v.holidays].sort((a, b) => a.start.localeCompare(b.start));
  const yearPosters = SPAIN_HOLIDAYS.filter((h) => h.kind === "year").map(toPoster);
  const schoolPosters = [
    ...SPAIN_HOLIDAYS.filter((h) => h.kind === "school").map(toPoster),
    ...mine.map(userToPoster),
  ];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!title.trim() || !start) return setErr("Нужны название и дата начала.");
    if (end && end < start) return setErr("Конец раньше начала.");
    setBusy(true);
    const id = editing?.id ?? draftId;
    const ok = await upsert("holidays", {
      id,
      title: title.trim(),
      start,
      end: end || start,
      ...(editing?.demo ? { demo: true } : {}),
    });
    setBusy(false);
    if (!ok)
      return setErr("Не сохранилось — нет связи с аккаунтом. Всё введённое осталось здесь, нажмите ещё раз.");
    setDraftId(newId());
    setTitle("");
    setStart("");
    setEnd("");
    setErr("");
    setEditing(null);
    toast.success(editing ? "Изменения сохранены" : "Праздник добавлен");
    setTab("mine");
  }

  function beginEdit(h: Holiday) {
    setEditing(h);
    setTitle(h.title);
    setStart(h.start);
    setEnd(h.end);
    setErr("");
    setTab("mine");
  }

  return (
    <div className="hz-page" data-testid="holidays-page">
      <header className="hz-head">
        <Link to="/more" className="hz-back" aria-label="Назад">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="hz-head-copy">
          <div className="hz-title-row">
            <h1 className="hz-title">ПРАЗДНИКИ</h1>
            <p className="hz-sub">ИСПАНИЯ • КАТАЛОНИЯ</p>
          </div>
        </div>
        <HolidayCatPeek className="hz-head-cat" />
      </header>

      <div role="tablist" aria-label="Разделы праздников" className="hz-tabs">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={cn("hz-tab", tab === id && "is-on")}
            onClick={() => setTab(id)}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hz-tab-label">{label}</span>
          </button>
        ))}
      </div>

      {tab === "year" && (
        <section aria-label="Праздники года" className="hz-grid">
          {yearPosters.map((h) => (
            <HolidayPoster key={h.id} h={h} />
          ))}
        </section>
      )}

      {tab === "school" && (
        <section aria-label="Школьные даты" className="grid gap-4">
          <p className="hz-lead">
            Каникулы и неучебные дни RMSI плюс ваши школьные периоды. Уроки в эти дни скрываются, кружки остаются.
          </p>
          <div className="hz-grid">
            {schoolPosters.map((h) => (
              <HolidayPoster
                key={h.id}
                h={h}
                {...(h.editable
                  ? {
                      onEdit: () => beginEdit(mine.find((x) => x.id === h.id)!),
                      onRemove: () => {
                        void remove("holidays", h.id).then((ok) =>
                          ok ? toast.success("Удалено") : toast.error("Не удалось удалить"),
                        );
                      },
                    }
                  : {})}
              />
            ))}
          </div>
          <Link to="/calendar" search={{ view: "school" }} className="mb-btn mb-btn-sm w-fit bg-ink text-milk">
            Школьный календарь RMSI
          </Link>
        </section>
      )}

      {tab === "mine" && (
        <section aria-label="Мои события" className="grid gap-5">
          <form onSubmit={submit} className="hz-form">
            <h2 className="hz-form-title">{editing ? "Изменить период" : "Добавить свой праздник"}</h2>
            <p className="hz-lead">Даты сохраняются в аккаунте и подсвечиваются в календаре.</p>
            <Field label="Название">
              <input className="mb-input" value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2 [&_input]:min-w-0">
              <Field label="С">
                <input type="date" className="mb-input" value={start} onChange={(e) => setStart(e.target.value)} />
              </Field>
              <Field label="По">
                <input type="date" className="mb-input" value={end} onChange={(e) => setEnd(e.target.value)} />
              </Field>
            </div>
            {err && (
              <p role="alert" className="rounded-2xl border border-line bg-coral px-4 py-3 font-bold">
                {err}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy} className="mb-btn mb-btn-primary h-auto shadow-none">
                {busy ? "Сохраняю…" : editing ? "Сохранить" : "Добавить"}
              </Button>
              {editing && (
                <Button
                  type="button"
                  variant="secondary"
                  className="mb-btn h-auto shadow-none"
                  onClick={() => {
                    setEditing(null);
                    setTitle("");
                    setStart("");
                    setEnd("");
                  }}
                >
                  Отмена
                </Button>
              )}
            </div>
          </form>

          {mine.length ? (
            <div className="hz-grid">
              {mine.map((h) => (
                <HolidayPoster
                  key={h.id}
                  h={userToPoster(h)}
                  {...(!h.demo
                    ? {
                        onEdit: () => beginEdit(h),
                        onRemove: () => {
                          void remove("holidays", h.id).then((ok) =>
                            ok ? toast.success("Удалено") : toast.error("Не удалось удалить"),
                          );
                        },
                      }
                    : {})}
                />
              ))}
            </div>
          ) : (
            <p className="hz-lead">Пока нет своих периодов — добавьте семейный праздник или школьную паузу выше.</p>
          )}
        </section>
      )}
    </div>
  );
}
