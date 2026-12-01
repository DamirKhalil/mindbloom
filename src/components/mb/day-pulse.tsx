import { Link } from "@tanstack/react-router";
import { CalendarDays, CloudSun, Mail } from "lucide-react";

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
        className="day-pulse-card day-pulse-cal"
      >
        <p className="day-pulse-kicker">Календарь</p>
        <p className="day-pulse-title">{eventsCount ? `${eventsCount} событий` : "Свободный день"}</p>
        <p className="day-pulse-meta">Открыть день · Google рядом</p>
        <CalendarDays className="day-pulse-ico" aria-hidden="true" />
      </Link>

      <Link to="/mail" className="day-pulse-card day-pulse-mail">
        <p className="day-pulse-kicker">Почта</p>
        <p className="day-pulse-title">{mailOk ? "Письма на связи" : "Почта ждёт"}</p>
        <p className="day-pulse-meta">{mailStatus}</p>
        <Mail className="day-pulse-ico" aria-hidden="true" />
      </Link>

      <div className="day-pulse-card day-pulse-wx">
        <p className="day-pulse-kicker">Погода</p>
        <p className="day-pulse-title">{weatherHint}</p>
        <p className="day-pulse-meta">День и вечер рядом</p>
        <CloudSun className="day-pulse-ico" aria-hidden="true" />
      </div>
    </section>
  );
}
