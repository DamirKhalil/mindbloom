import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Peeker } from "./peeker";
import calendarArt from "@/assets/art-calendar.png";
import notesArt from "@/assets/art-notes.png";
import tripsArt from "@/assets/art-trips.png";
import { cn } from "@/lib/utils";

export type RailFacts = { eventsToday: number; tasksLeft: number; notes: number; trips: number; monthEvents: number; mailStatus: string };

type Item = { id: string; title: string; fact: string; bg: string; dark?: boolean; art: ReactNode; link: (cls: string, body: ReactNode) => ReactNode };

const pic = (src: string, w: number) => (
  <img src={src} alt="" width={w} height={704} loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover" />
);

export function SectionRail({ f }: { f: RailFacts }) {
  const rail = useRef<HTMLUListElement>(null);
  const [idx, setIdx] = useState(0);
  const target = useRef<number | null>(null);
  const items: Item[] = [
    { id: "cal", title: "Календарь", fact: `${f.monthEvents} в этом месяце`, bg: "var(--peri)", art: pic(calendarArt, 1232), link: (c, b) => <Link to="/calendar" search={{ view: "month" }} className={c}>{b}</Link> },
    { id: "notes", title: "Заметки", fact: f.notes ? `${f.notes} заметок` : "Пока пусто", bg: "oklch(0.85 0.08 45)", art: pic(notesArt, 1184), link: (c, b) => <Link to="/notes" className={c}>{b}</Link> },
    { id: "trips", title: "Поездки", fact: f.trips ? `${f.trips} планов` : "Планов нет", bg: "var(--navy)", dark: true, art: pic(tripsArt, 1264), link: (c, b) => <Link to="/trips" className={c}>{b}</Link> },
    { id: "tasks", title: "Задачи", fact: f.tasksLeft ? `${f.tasksLeft} осталось` : "Активных нет", bg: "var(--skyblue)", art: <Peeker shape="dome" color="var(--chartreuse)" look={[-0.5, -0.4]} nose className="absolute -bottom-6 right-2 h-[78%]" />, link: (c, b) => <Link to="/tasks" className={c}>{b}</Link> },
    { id: "mail", title: "Почта", fact: f.mailStatus, bg: "var(--lilac)", art: <Peeker shape="dome" color="var(--apricot)" eyes="sleepy" className="absolute -bottom-10 right-4 h-[76%]" />, link: (c, b) => <Link to="/mail" className={c}>{b}</Link> },
    { id: "docs", title: "Документы", fact: "Хранилище закрыто", bg: "var(--sun)", art: <Peeker shape="tall" color="var(--navy)" eyes="lidded" look={[0, 0.5]} className="absolute -bottom-16 right-6 h-[90%]" />, link: (c, b) => <Link to="/documents" className={c}>{b}</Link> },
  ];

  const step = () => {
    const first = rail.current?.children[0] as HTMLElement | undefined;
    return first ? first.offsetWidth + 16 : 1;
  };
  const goTo = (i: number) => {
    const el = rail.current;
    if (!el) return;
    const n = Math.max(0, Math.min(items.length - 1, i));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.current = reduce ? null : n;
    el.scrollTo({ left: n * step(), behavior: reduce ? "auto" : "smooth" });
    setIdx(n);
  };
  const onScroll = () => {
    const el = rail.current;
    if (!el || target.current !== null) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setIdx(atEnd ? items.length - 1 : Math.round(el.scrollLeft / step()));
  };
  const arrow = "mb-btn mb-icon-btn h-12 w-12 min-h-12 bg-card shadow-[0_2px_8px_oklch(0.2_0.07_275/0.12)]";

  return (
    <section aria-labelledby="rail-title" aria-roledescription="карусель" className="min-w-0">
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="rail-title" className="min-w-0 text-[28px] font-extrabold md:text-[34px]">Всё под рукой</h2>
        <div className="flex shrink-0 items-center gap-3">
          <span className="sr-only" aria-live="polite">{idx + 1} из {items.length}</span>
          <button type="button" className={arrow} aria-label="Предыдущий раздел" disabled={idx === 0} onClick={() => goTo(idx - 1)}>
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <button type="button" className={arrow} aria-label="Следующий раздел" disabled={idx === items.length - 1} onClick={() => goTo(idx + 1)}>
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div role="group" aria-label="Перейти к разделу" className="mb-4 flex flex-wrap gap-2 lg:hidden">
        {items.map((it, i) => (
          <button key={it.id} type="button" aria-current={idx === i ? "true" : undefined} onClick={() => goTo(i)} className={cn("mb-btn mb-btn-sm", idx === i ? "mb-btn-primary" : "bg-card ring-1 ring-line")}>
            {it.title}
          </button>
        ))}
      </div>
      <ul ref={rail} onScroll={onScroll} onScrollEnd={() => { target.current = null; }} className="mb-rail -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-3 motion-reduce:scroll-auto">
        {items.map((it, i) => (
          <li key={it.id} className="w-[84%] shrink-0 snap-start sm:w-[46%] lg:w-[31.6%]" aria-label={`${i + 1} из ${items.length}: ${it.title}`}>
            {it.link(
              cn("mb-lift relative block aspect-[410/232] overflow-hidden rounded-[28px] focus-visible:outline-4 focus-visible:outline-offset-2", it.dark ? "text-cream" : "text-ink"),
              <>
                <span className="absolute inset-0" style={{ background: it.bg }} aria-hidden="true" />
                <span aria-hidden="true">{it.art}</span>
                <span className="relative z-10 block p-5 md:px-7 md:py-4">
                  <span className="block text-[30px] font-extrabold leading-tight md:text-[34px]">{it.title}</span>
                  <span className={cn("mt-1 inline-block rounded-full px-3 py-0.5 text-[15px] font-bold", it.dark ? "bg-cream text-ink" : "bg-card/85 text-ink")}>{it.fact}</span>
                </span>
              </>,
            )}
          </li>
        ))}
      </ul>
      <div className="mt-1 flex justify-center gap-2 lg:hidden" aria-hidden="true">
        {items.map((it, i) => (
          <span key={it.id} className={cn("h-2.5 rounded-full transition-all duration-200", i === idx ? "w-8 bg-ink" : "w-2.5 bg-line")} />
        ))}
      </div>
    </section>
  );
}
