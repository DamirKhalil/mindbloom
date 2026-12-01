import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Field } from "./ui";

/** Opens a real provider search with the chosen parameters. No prices or offers are shown here. */
export function TripSearch() {
  const [from, setFrom] = useState("Барселона");
  const [to, setTo] = useState("Европа");
  const [date, setDate] = useState("");
  const [back, setBack] = useState("");
  const q = `Авиабилеты из ${from} в ${to}${date ? ` ${date}` : ""}${back ? ` обратно ${back}` : ""}`;
  const url = `https://www.google.com/travel/flights?hl=ru&q=${encodeURIComponent(q)}`;
  return (
    <section aria-labelledby="ts-title" className="mb-6 rounded-[28px] bg-skyblue p-5 text-ink md:p-6">
      <h2 id="ts-title" className="text-[24px] font-extrabold">Найти поездку</h2>
      <p className="mt-1">Откроется поиск Google Flights с этими параметрами — цены смотрите там. Автоматическая подборка билетов в кабинете ждёт источника данных и пока не работает.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Откуда"><input className="mb-input bg-card" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="Куда"><input className="mb-input bg-card" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Испания, Европа, город" /></Field>
        <Field label="Туда"><input type="date" className="mb-input bg-card" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Обратно"><input type="date" className="mb-input bg-card" value={back} onChange={(e) => setBack(e.target.value)} /></Field>
      </div>
      <a href={url} target="_blank" rel="noopener noreferrer" className="mb-btn mb-btn-primary mt-4">Искать билеты <ExternalLink className="h-5 w-5" aria-hidden="true" /><span className="sr-only">(откроется в новой вкладке)</span></a>
    </section>
  );
}
