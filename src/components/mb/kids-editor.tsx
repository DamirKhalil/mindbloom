import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import { childrenOn, DAYS, kidsSchema, type Day, type Kids } from "@/lib/kids";
import { ChildPlan } from "./child-plan";
import { setKids, useData } from "@/lib/store";
import { addDays, todayKey, weekday } from "@/lib/dates";

const DAY_RU: Record<Day, string> = {
  mon: "Пн",
  tue: "Вт",
  wed: "Ср",
  thu: "Чт",
  fri: "Пт",
  sat: "Сб",
  sun: "Вс",
};
type Row = { title: string; start?: string | undefined; end?: string | undefined };
type Child = Kids["children"][number];
const blankChild = (): Child => ({
  name: "",
  school: { start: "09:00", end: "16:45" },
  lessons: {},
  clubs: [],
  kit: { sport: [], swim: [] },
});
const clean = (r: Row): Row => ({
  title: r.title,
  ...(r.start ? { start: r.start } : {}),
  ...(r.end ? { end: r.end } : {}),
});

function TimeRow({
  r,
  onChange,
  onRemove,
  label,
  subject = false,
}: {
  r: Row;
  onChange: (r: Row) => void;
  onRemove: () => void;
  label: string;
  subject?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 ${subject ? "" : "sm:grid-cols-[minmax(0,1fr)_110px_110px_auto]"}`}
    >
      <input
        aria-label={`${label}: название`}
        className="mb-input"
        placeholder="Название"
        value={r.title}
        onChange={(e) => onChange({ ...r, title: e.target.value })}
      />
      <button
        type="button"
        className="mb-btn mb-btn-sm sm:order-last"
        onClick={onRemove}
        aria-label={`Удалить: ${r.title || label}`}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
      {!subject && (
        <>
          <input
            aria-label={`${label}: начало`}
            type="time"
            className="mb-input"
            value={r.start ?? ""}
            onChange={(e) => onChange({ ...r, start: e.target.value })}
          />
          <input
            aria-label={`${label}: конец`}
            type="time"
            className="mb-input"
            value={r.end ?? ""}
            onChange={(e) => onChange({ ...r, end: e.target.value })}
          />
        </>
      )}
    </div>
  );
}

/** Form editor for the children's weekly schedule, saved to the signed-in account. */
export function KidsEditor() {
  const d = useData();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [k, setK] = useState<Kids>(() => structuredClone(d.kids));
  const [day, setDay] = useState<Day>("mon");
  const [err, setErr] = useState<string | null>(null);
  const setChild = (i: number, c: Child) =>
    setK({ ...k, children: k.children.map((x, j) => (j === i ? c : x)) });

  async function save() {
    if (busy) return;
    const draft: Kids = {
      children: k.children.map((c) => ({
        ...c,
        lessons: Object.fromEntries(
          Object.entries(c.lessons).map(([dd, rows]) => [
            dd,
            (rows ?? []).filter((r) => r.title.trim()).map(clean),
          ]),
        ),
        clubs: c.clubs
          .filter((r) => r.title.trim())
          .map((r) => ({ ...clean(r), day: r.day, pauseOnSchoolHoliday: r.pauseOnSchoolHoliday })),
      })),
      exceptions: k.exceptions.filter((e) => e.date),
    };
    const r = kidsSchema.safeParse(draft);
    if (!r.success) {
      const i = r.error.issues[0];
      if (!i) return;
      const where =
        i.path[0] === "children"
          ? "Проверьте имя ребёнка и время (ЧЧ:ММ)"
          : "Проверьте исключения: нужна дата и пояснение";
      return setErr(`${where}. ${i.message}`);
    }
    setErr(null);
    setBusy(true);
    const ok = await setKids(r.data);
    setBusy(false);
    if (!ok)
      return setErr(
        "Не сохранилось — нет связи с аккаунтом. Всё введённое осталось в форме, нажмите «Сохранить» ещё раз.",
      );
    toast.success("Расписание сохранено");
    setEditing(false);
  }

  if (!editing) {
    const today = todayKey();
    const date = addDays(today, DAYS.indexOf(day) - weekday(today));
    const plans = childrenOn({ ...d.kids, exceptions: [] }, date, null);
    return (
      <div className="mt-4 grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="День недели" className="flex flex-wrap gap-1">
            {DAYS.map((dd) => (
              <button
                key={dd}
                type="button"
                role="tab"
                aria-selected={day === dd}
                onClick={() => setDay(dd)}
                className={`mb-btn mb-btn-sm ${day === dd ? "mb-btn-primary" : "mb-btn-light"}`}
              >
                {DAY_RU[dd]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="mb-btn mb-btn-sm mb-btn-light"
            onClick={() => {
              setK(structuredClone(d.kids));
              setEditing(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            Изменить
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((c, i) => (
            <ChildPlan key={c.name} child={c} index={i} />
          ))}
        </div>
        {!plans.length && <p>Расписание пока не добавлено.</p>}
        {d.kids.exceptions.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="font-bold">Исключения</h3>
            {d.kids.exceptions.map((e, i) => (
              <p key={i} className="mt-1 text-[15px]">
                {e.date} · {e.child || "Все дети"} · {e.note}
                {e.noLessons ? " · без уроков" : ""}
                {e.noClubs ? " · без кружков" : ""}
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3 grid gap-5">
      <button
        type="button"
        disabled={busy}
        className="mb-btn mb-btn-sm self-end"
        onClick={() => setEditing(false)}
      >
        <X className="h-4 w-4" />
        Отмена
      </button>
      <p>
        Уроки и кружки повторяются каждую неделю. Для каждого кружка можно указать, отменяется ли он
        в школьные выходные.
      </p>
      {k.children.length === 0 && (
        <p className="rounded-2xl bg-paper p-3">Пока нет ни одного ребёнка. Добавьте первого.</p>
      )}
      {k.children.map((c, i) => {
        const lessons = c.lessons[day] ?? [];
        return (
          <fieldset key={i} className="grid gap-3 rounded-lg border border-line bg-card p-4">
            <legend className="sr-only">Ребёнок {i + 1}</legend>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
              <label className="grid gap-1 font-bold">
                Имя
                <input
                  className="mb-input font-normal"
                  value={c.name}
                  onChange={(e) => setChild(i, { ...c, name: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="mb-btn mb-btn-danger"
                onClick={() => setK({ ...k, children: k.children.filter((_, j) => j !== i) })}
              >
                Удалить ребёнка
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-[15px] font-semibold">
                Школа с
                <input
                  aria-label={`${c.name}: школа с`}
                  type="time"
                  className="mb-input"
                  value={c.school.start}
                  onChange={(e) =>
                    setChild(i, { ...c, school: { ...c.school, start: e.target.value } })
                  }
                />
              </label>
              <label className="grid gap-1 text-[15px] font-semibold">
                Школа до
                <input
                  aria-label={`${c.name}: школа до`}
                  type="time"
                  className="mb-input"
                  value={c.school.end}
                  onChange={(e) =>
                    setChild(i, { ...c, school: { ...c.school, end: e.target.value } })
                  }
                />
              </label>
            </div>
            <div role="tablist" aria-label="День недели" className="flex flex-wrap gap-1">
              {DAYS.map((dd) => (
                <button
                  key={dd}
                  role="tab"
                  aria-selected={day === dd}
                  type="button"
                  onClick={() => setDay(dd)}
                  className={`mb-btn mb-btn-sm ${day === dd ? "mb-btn-primary" : "bg-card"}`}
                >
                  {DAY_RU[dd]}
                </button>
              ))}
            </div>
            <div className="grid gap-2">
              <p className="font-bold">Уроки · {DAY_RU[day]}</p>
              {lessons.map((r, j) => (
                <TimeRow
                  subject
                  key={j}
                  label="Урок"
                  r={r}
                  onChange={(nr) =>
                    setChild(i, {
                      ...c,
                      lessons: { ...c.lessons, [day]: lessons.map((x, q) => (q === j ? nr : x)) },
                    })
                  }
                  onRemove={() =>
                    setChild(i, {
                      ...c,
                      lessons: { ...c.lessons, [day]: lessons.filter((_, q) => q !== j) },
                    })
                  }
                />
              ))}
              <button
                type="button"
                className="mb-btn mb-btn-sm self-start bg-card"
                onClick={() =>
                  setChild(i, {
                    ...c,
                    lessons: { ...c.lessons, [day]: [...lessons, { title: "" }] },
                  })
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Урок
              </button>
            </div>
            <div className="grid gap-2">
              <p className="font-bold">Кружки · {DAY_RU[day]}</p>
              {c.clubs.map((r, j) =>
                r.day !== day ? null : (
                  <div key={j} className="grid gap-2">
                    <TimeRow
                      label="Кружок"
                      r={r}
                      onChange={(nr) =>
                        setChild(i, {
                          ...c,
                          clubs: c.clubs.map((x, q) => (q === j ? { ...x, ...nr, day } : x)),
                        })
                      }
                      onRemove={() =>
                        setChild(i, { ...c, clubs: c.clubs.filter((_, q) => q !== j) })
                      }
                    />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0"
                        checked={r.pauseOnSchoolHoliday ?? false}
                        onChange={(e) =>
                          setChild(i, {
                            ...c,
                            clubs: c.clubs.map((x, q) =>
                              q === j ? { ...x, pauseOnSchoolHoliday: e.target.checked } : x,
                            ),
                          })
                        }
                      />
                      Отменяется в школьные выходные
                    </label>
                  </div>
                ),
              )}
              <button
                type="button"
                className="mb-btn mb-btn-sm self-start bg-card"
                onClick={() => setChild(i, { ...c, clubs: [...c.clubs, { day, title: "" }] })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Кружок
              </button>
            </div>
            <div className="flex flex-wrap gap-4">
              {(["sport", "swim"] as const).map((kind) => (
                <label key={kind} className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={c.kit[kind].includes(day)}
                    onChange={(e) =>
                      setChild(i, {
                        ...c,
                        kit: {
                          ...c.kit,
                          [kind]: e.target.checked
                            ? [...c.kit[kind], day]
                            : c.kit[kind].filter((x) => x !== day),
                        },
                      })
                    }
                  />
                  {kind === "sport" ? "Спортивная форма" : "Плавание"} в {DAY_RU[day]}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <button
        type="button"
        className="mb-btn self-start bg-card ring-1 ring-line"
        onClick={() => setK({ ...k, children: [...k.children, blankChild()] })}
      >
        <Plus className="h-5 w-5" aria-hidden="true" /> Добавить ребёнка
      </button>

      <div className="grid gap-2">
        <p className="text-[19px] font-extrabold">Исключения по датам</p>
        {k.exceptions.map((e, j) => {
          const setE = (p: Partial<typeof e>) =>
            setK({ ...k, exceptions: k.exceptions.map((x, q) => (q === j ? { ...x, ...p } : x)) });
          return (
            <div
              key={j}
              className="grid gap-2 rounded-2xl bg-milk p-3 sm:grid-cols-[160px_160px_minmax(0,1fr)_auto]"
            >
              <input
                aria-label="Дата исключения"
                type="date"
                className="mb-input"
                value={e.date}
                onChange={(ev) => setE({ date: ev.target.value })}
              />
              <select
                aria-label="Для кого"
                className="mb-input"
                value={e.child ?? ""}
                onChange={(ev) => setE({ child: ev.target.value || undefined })}
              >
                <option value="">Все дети</option>
                {k.children.map(
                  (c, q) =>
                    c.name && (
                      <option key={q} value={c.name}>
                        {c.name}
                      </option>
                    ),
                )}
              </select>
              <input
                aria-label="Пояснение"
                className="mb-input"
                placeholder="Например: экскурсия"
                value={e.note}
                onChange={(ev) => setE({ note: ev.target.value })}
              />
              <button
                type="button"
                className="mb-btn mb-btn-sm"
                onClick={() => setK({ ...k, exceptions: k.exceptions.filter((_, q) => q !== j) })}
                aria-label="Удалить исключение"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={!!e.noLessons}
                  onChange={(ev) => setE({ noLessons: ev.target.checked })}
                />{" "}
                Нет уроков
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={!!e.noClubs}
                  onChange={(ev) => setE({ noClubs: ev.target.checked })}
                />{" "}
                Нет кружков
              </label>
            </div>
          );
        })}
        <button
          type="button"
          className="mb-btn mb-btn-sm self-start bg-card"
          onClick={() => setK({ ...k, exceptions: [...k.exceptions, { date: "", note: "" }] })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Исключение
        </button>
      </div>

      {err && (
        <p role="alert" className="font-bold text-destructive">
          {err}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        className="mb-btn mb-btn-primary self-start"
        onClick={save}
      >
        Сохранить расписание
      </button>
    </div>
  );
}
