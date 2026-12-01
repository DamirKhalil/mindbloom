import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { overlaps, todayKey, TZ } from "@/lib/dates";
import { childrenOn } from "@/lib/kids";
import { useView } from "@/lib/store";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function KidsReminders() {
  const { kids, holidays } = useView();
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (!kids.children.length) return;

    function remind() {
      if (document.visibilityState !== "visible") return;
      const now = new Date();
      const date = todayKey(now);
      const time = clock.format(now);
      const holiday = holidays.find((h) => overlaps(date, h.start, h.end));
      for (const child of childrenOn(kids, date, holiday?.title ?? null)) {
        for (const club of child.clubs) {
          if (club.start !== time) continue;
          const id = JSON.stringify([date, time, child.name, club.title]);
          if (shown.current.has(id)) continue;
          shown.current.add(id);
          toast(`${child.name} · ${club.title}`, { id, description: `Сегодня в ${time}` });
        }
      }
    }

    remind();
    const timer = window.setInterval(remind, 15_000);
    document.addEventListener("visibilitychange", remind);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", remind);
    };
  }, [kids, holidays]);

  return null;
}
