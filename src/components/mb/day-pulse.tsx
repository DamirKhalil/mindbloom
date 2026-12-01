import { Link } from "@tanstack/react-router";
import { CalendarDays, CloudSun, Mail } from "lucide-react";
import { Peeker } from "./peeker";

type Props = {
  eventsCount: number;
  mailStatus: string;
  weatherHint: string;
  day: string;
};

export function DayPulse({ eventsCount, mailStatus, weatherHint, day }: Props) {
  const mailOk = /подключ/i.test(mailStatus);
  return (
    <section aria-label="Связка дня" className="day-pulse">
      <Link
        to="/calendar"
        search={{ view: "day", date: day }}
        className="day-pulse-card bg-lilac text-ink"
      >
        <p className="day-pulse-kicker">Календарь</p>
        <p className="day-pulse-title">{eventsCount ? `${eventsCount} событий` : "Свободный день"}</p>
        <p className="day-pulse-meta">Открыть день · Google рядом</p>
        <CalendarDays className="absolute bottom-3 right-3 h-8 w-8 opacity-25" aria-hidden="true" />
      </Link>

      <Link to="/mail" className="day-pulse-card bg-paper text-ink">
        <p className="day-pulse-kicker">Почта</p>
        <p className="day-pulse-title">{mailOk ? "Письма на связи" : "Почта ждёт"}</p>
        <p className="day-pulse-meta">{mailStatus}</p>
        <Peeker
          shape="dome"
          color="var(--apricot)"
          eyes={mailOk ? "open" : "sleepy"}
          className="absolute -bottom-8 -right-2 h-[92px] w-[92px]"
        />
      </Link>

      <div className="day-pulse-card bg-skyblue text-ink">
        <p className="day-pulse-kicker">Погода</p>
        <p className="day-pulse-title">{weatherHint}</p>
        <p className="day-pulse-meta">День и вечер · Барселона</p>
        <CloudSun className="absolute bottom-3 right-3 h-8 w-8 opacity-30" aria-hidden="true" />
      </div>
    </section>
  );
}
