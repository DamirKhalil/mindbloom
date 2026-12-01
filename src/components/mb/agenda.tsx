import { Pencil } from "lucide-react";
import type { CalEvent } from "@/lib/store";
import { useQuickAdd } from "./quick-add";
import { DemoBadge } from "./ui";
import { demoToast } from "./task-row";

export function Agenda({ events, tone = "light" }: { events: CalEvent[]; tone?: "light" | "bloom" }) {
  const { open } = useQuickAdd();
  return (
    <ol className="relative grid gap-3">
      <span aria-hidden="true" className={"absolute bottom-3 left-[38px] top-3 w-0.5 " + (tone === "bloom" ? "bg-cream/40" : "bg-line")} />
      {events.map((e) => (
        <li key={e.id} className="relative">
          <button
            type="button"
            onClick={() => (e.demo ? demoToast() : open({ kind: "event", id: e.id }))}
            className="grid w-full grid-cols-[78px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-line bg-card p-2.5 text-left text-ink transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            aria-label={`${e.start ?? "Весь день"} ${e.title}${e.demo ? " (пример)" : ", изменить"}`}
          >
            <span className="rounded-xl bg-plum px-2 py-2 text-center text-sm font-extrabold text-cream">
              {e.start ?? "день"}
              {e.end && <span className="block text-[14px] font-bold text-cream/75">{e.end}</span>}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold">{e.title}</span>
              {e.place && <span className="block truncate text-sm text-muted-foreground">{e.place}</span>}
            </span>
            {e.demo ? <DemoBadge /> : <Pencil className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />}
          </button>
        </li>
      ))}
    </ol>
  );
}
