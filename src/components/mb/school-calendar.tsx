import { useRef, useState } from "react";
import { Minus, Plus, ZoomIn } from "lucide-react";
import {
  RMSI_GRID,
  RMSI_MARK_LABEL,
  RMSI_MONTHS,
  RMSI_POSTER,
  RMSI_WEEKDAYS,
  RMSI_YEAR_LABEL,
  monthDayKeys,
  rmsiDay,
  rmsiMarkColor,
  type RmsiMonth,
} from "@/lib/rmsi-calendar";
import { parseKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

function MonthCard({
  month,
  selected,
  today,
  onSelect,
}: {
  month: RmsiMonth;
  selected: string;
  today: string;
  onSelect: (date: string) => void;
}) {
  const cells = monthDayKeys(month.year, month.month);
  return (
    <article className="rmsi-month" aria-label={`${month.label} ${month.year}`}>
      <header className="rmsi-month-head">
        <h3 className="rmsi-month-title">
          {month.label}
          <span className="rmsi-star" style={{ color: month.star }} aria-hidden="true">
            *
          </span>
        </h3>
      </header>
      <div className="rmsi-month-art-wrap">
        <img src={month.art} alt="" className="rmsi-month-art" loading="lazy" decoding="async" />
      </div>
      <div className="rmsi-weekdays" aria-hidden="true">
        {RMSI_WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="rmsi-days">
        {cells.map((k, i) => {
          if (!k) return <span key={`e-${i}`} className="rmsi-day is-empty" />;
          const mark = rmsiDay(k);
          const day = parseKey(k).d;
          const isSel = k === selected;
          const isToday = k === today;
          return (
            <button
              key={k}
              type="button"
              className={cn("rmsi-day", isSel && "is-selected", isToday && "is-today")}
              style={mark ? { background: rmsiMarkColor(mark.mark) } : undefined}
              aria-label={`${k}${mark ? `, ${mark.title}` : ""}`}
              aria-pressed={isSel}
              onClick={() => onSelect(k)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </article>
  );
}

export function SchoolCalendar({
  today,
  selected,
  onSelect,
}: {
  today: string;
  selected: string;
  onSelect: (date: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const hit = rmsiDay(selected);

  return (
    <div className="rmsi-cal" data-testid="school-calendar">
      <div className="rmsi-cal-banner">
        <p className="rmsi-brand">RMSI</p>
        <p className="rmsi-year">{RMSI_YEAR_LABEL}</p>
        <h2 className="rmsi-heading">CALENDARIO ESCOLAR</h2>
        <p className="rmsi-note">
          Официальный школьный календарь 2026–2027. Каникулы и неучебные дни скрывают уроки Альберта и Лауры; кружки остаются.
        </p>
      </div>

      <section className="rmsi-poster-block" aria-label="Постер RMSI с увеличением">
        <div className="rmsi-zoom-bar">
          <span className="inline-flex items-center gap-1 text-[14px] font-bold">
            <ZoomIn className="h-4 w-4" aria-hidden="true" /> Увеличение
          </span>
          <button type="button" className="mb-btn mb-btn-sm mb-icon-btn" aria-label="Уменьшить" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}>
            <Minus className="h-4 w-4" />
          </button>
          <button type="button" className="mb-btn mb-btn-sm mb-icon-btn" aria-label="Увеличить" onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}>
            <Plus className="h-4 w-4" />
          </button>
          <span className="text-[14px] font-bold tabular-nums">{Math.round(zoom * 100)}%</span>
        </div>
        <div ref={scroller} className="rmsi-poster-scroll">
          <img
            src={RMSI_POSTER}
            alt="RMSI Calendario escolar 2026–2027"
            className="rmsi-poster"
            style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
            draggable={false}
          />
        </div>
        <p className="mt-2 text-[13px] text-muted-foreground">На iPhone можно щипком увеличить постер. Ниже — интерактивные месяцы с теми же иллюстрациями.</p>
      </section>

      <div className="rmsi-legend" aria-label="Обозначения">
        <span><i style={{ background: rmsiMarkColor("vacaciones") }} /> Каникулы</span>
        <span><i style={{ background: rmsiMarkColor("festivo") }} /> Праздник</span>
        <span><i style={{ background: rmsiMarkColor("libre") }} /> Неучебный</span>
        <span><i style={{ background: rmsiMarkColor("local") }} /> Местный</span>
      </div>

      <div className="rmsi-months">
        {RMSI_MONTHS.map((m) => (
          <MonthCard key={m.id} month={m} selected={selected} today={today} onSelect={onSelect} />
        ))}
      </div>

      <aside className="rmsi-selected" aria-live="polite">
        {hit ? (
          <>
            <p className="text-[14px] font-bold uppercase tracking-wide text-muted-foreground">{RMSI_MARK_LABEL[hit.mark]}</p>
            <p className="mt-1 text-[22px] font-extrabold">{hit.title}</p>
            <p className="mt-1 text-[15px] text-muted-foreground">{selected} · уроков нет, кружки по расписанию</p>
          </>
        ) : (
          <p className="text-[15px] text-muted-foreground">Выберите дату — покажем, учебный это день или выходной RMSI.</p>
        )}
        <img src={RMSI_GRID} alt="" className="sr-only" />
      </aside>
    </div>
  );
}
