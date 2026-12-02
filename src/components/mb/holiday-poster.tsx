import { Pencil, Trash2 } from "lucide-react";
import { holidayBadgeParts, type HolidayTheme } from "@/lib/spain-holidays";
import { HolidayArt } from "./holiday-art";
import { cn } from "@/lib/utils";

export type PosterHoliday = {
  id: string;
  title: string;
  start: string;
  end: string;
  blurb: string;
  theme: HolidayTheme;
  editable?: boolean;
};

export function HolidayPoster({
  h,
  onEdit,
  onRemove,
}: {
  h: PosterHoliday;
  onEdit?: () => void;
  onRemove?: () => void;
}) {
  const badge = holidayBadgeParts(h.start, h.end);
  return (
    <article className={cn("hz-card", `hz-theme-${h.theme}`)} data-testid="holiday-poster">
      <header className="hz-card-top">
        <h3 className="hz-card-title">{h.title}</h3>
        <time className="hz-date-badge" dateTime={h.start}>
          <span className="hz-date-day">{badge.day}</span>
          <span className="hz-date-month">{badge.month}</span>
        </time>
      </header>
      <div className="hz-art-wrap" aria-hidden="true">
        <HolidayArt theme={h.theme} />
      </div>
      <p className="hz-blurb">{h.blurb}</p>
      {(onEdit || onRemove) && (
        <div className="hz-card-actions">
          {onEdit && (
            <button type="button" className="hz-icon-btn" aria-label={`Изменить «${h.title}»`} onClick={onEdit}>
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onRemove && (
            <button type="button" className="hz-icon-btn" aria-label={`Удалить «${h.title}»`} onClick={onRemove}>
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
