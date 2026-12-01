import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { eventKind, KIND_BG, KIND_LABEL, type DayEvent } from "@/lib/event-kind";
import { formatDayMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { EventArt } from "./event-art";
import { useQuickAdd } from "./quick-add";

export function EventCard({ e, featured = false, index = 0 }: { e: DayEvent; featured?: boolean; index?: number }) {
  const { open } = useQuickAdd();
  const kind = eventKind(e.title);
  const time = e.start ? (e.end ? `${e.start}–${e.end}` : e.start) : "Весь день";
  const editable = e.source === "local";
  const localId = e.localId;
  const body = (
    <>
      <div className="event-card-header">
        <div className="event-card-meta">
          <span className="event-card-category">{KIND_LABEL[kind]}</span>
          <time dateTime={e.date}>{formatDayMonth(e.date)}</time>
          {e.account && (
            <span className="event-card-account" data-testid="event-account">
              Google · {e.account}
            </span>
          )}
        </div>
        {editable && localId && <Button variant="ghost" size="icon" className="event-card-edit h-11 w-11 shrink-0 rounded-full" title="Изменить событие" aria-label={`${time}, ${e.title}, изменить`} onClick={() => open({ kind: "event", id: localId })}><Pencil aria-hidden="true" /></Button>}
      </div>
      <div className="event-card-body">
        <div className="event-card-copy">
          <time className="event-card-time" data-testid="event-time">
            {e.start ? (
              <>
                <span className="event-card-clock">{e.start}</span>
                {e.end && <span className="event-card-clock">–{e.end}</span>}
              </>
            ) : (
              "Весь день"
            )}
          </time>
          <h3 className="event-card-title">{e.title}</h3>
          {e.place && <p className="event-card-place">{e.place}</p>}
        </div>
        <div className="event-card-art">
          <EventArt kind={kind} />
        </div>
      </div>
    </>
  );
  const cls = cn("event-card mb-card-enter relative isolate self-start text-ink", featured && "event-card-featured", KIND_BG[kind]);
  return <article className={cls} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }} data-testid="event-card">{body}</article>;
}
