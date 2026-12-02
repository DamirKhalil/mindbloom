import { Link } from "@tanstack/react-router";
import { childrenOn } from "@/lib/kids";
import { overlaps } from "@/lib/dates";
import { rmsiNoSchool } from "@/lib/rmsi-calendar";
import { useView } from "@/lib/store";
import { ChildPlan } from "./child-plan";

export function KidsToday({ day }: { day: string }) {
  const v = useView();
  const rmsi = rmsiNoSchool(day);
  const hol = v.holidays.find((h) => overlaps(day, h.start, h.end));
  const holidayTitle = rmsi?.title ?? hol?.title ?? null;
  const list = childrenOn(v.kids, day, holidayTitle);
  return (
    <section aria-labelledby="kids-title" className="grid min-w-0 gap-3">
      <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <h2 id="kids-title" className="min-w-0 break-words text-[24px] font-bold">
          Дети {day === v.today ? "сегодня" : "в этот день"}
        </h2>
        <Link to="/settings" hash="kids" className="min-w-0 break-words font-bold underline underline-offset-4">
          Расписание
        </Link>
      </div>
      {!list.length ? (
        <div className="min-w-0 rounded-[28px] bg-card p-6">
          <p className="break-words text-[22px] font-bold">Расписание детей не добавлено</p>
          <p className="mt-1 text-muted-foreground">
            Внесите уроки и кружки в Настройках — они хранятся в вашем аккаунте.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c, i) => (
            <ChildPlan key={c.name} child={c} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
