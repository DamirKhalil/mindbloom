import { Link } from "@tanstack/react-router";
import { childrenOn } from "@/lib/kids";
import { overlaps, weekday } from "@/lib/dates";
import { rmsiMonthForDate, rmsiNoSchool, RMSI_MARK_LABEL } from "@/lib/rmsi-calendar";
import { useView } from "@/lib/store";

export function NoSchoolCard({ day }: { day: string }) {
  const v = useView();
  const rmsi = rmsiNoSchool(day);
  const userHol = v.holidays.find((h) => overlaps(day, h.start, h.end));
  const offTitle = rmsi?.title ?? userHol?.title;
  if (!offTitle) return null;
  // Pure weekend without RMSI/user holiday: no special card.
  if (!rmsi && !userHol) return null;
  if (!rmsi && !userHol && weekday(day) >= 5) return null;

  const month = rmsiMonthForDate(day);
  const kids = childrenOn(v.kids, day, offTitle);
  const clubs = kids.flatMap((c) => c.clubs.map((x) => ({ child: c.name, ...x })));

  return (
    <section
      aria-label="Сегодня школы нет"
      className="no-school-card"
      data-testid="no-school-card"
      style={month ? { ["--no-school-star" as string]: month.star } : undefined}
    >
      <div className="no-school-copy">
        <p className="no-school-kicker">{rmsi ? RMSI_MARK_LABEL[rmsi.mark] : "Школьные выходные"}</p>
        <h2 className="no-school-title">Сегодня школы нет</h2>
        <p className="no-school-text">
          {offTitle}. Уроки скрыты; внешкольные занятия — если есть в расписании.
        </p>
        {clubs.length ? (
          <ul className="no-school-clubs">
            {clubs.map((c, i) => (
              <li key={`${c.child}-${i}`}>
                <b>{c.child}</b>: {c.start ? `${c.start} · ` : ""}
                {c.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[15px] font-semibold text-muted-foreground">
            Кружков на этот день нет — свободный день.
          </p>
        )}
        <Link to="/calendar" search={{ view: "school", date: day }} className="mb-btn mb-btn-sm mt-4 bg-ink text-milk">
          Школьный календарь RMSI
        </Link>
      </div>
      {month && (
        <div className="no-school-art" aria-hidden="true">
          <img src={month.art} alt="" />
        </div>
      )}
    </section>
  );
}
