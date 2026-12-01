import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { pageHead } from "@/lib/head";
import { PageHeader } from "@/components/mb/ui";
import { Peeker } from "@/components/mb/peeker";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => pageHead("Документы", "Структура документов. Защищенное хранилище пока не подключено."),
  component: DocsPage,
});

const FOLDERS = [
  { t: "Удостоверения", d: "паспорта, ID", c: "bg-paper" },
  { t: "Школа", d: "справки, расписания", c: "bg-paper" },
  { t: "Здоровье", d: "медицинские бумаги", c: "bg-paper" },
  { t: "Поездки", d: "билеты, страховки", c: "bg-paper" },
  { t: "Дом", d: "договоры, счета", c: "bg-paper" },
];

function DocsPage() {
  return (
    <div>
      <PageHeader kicker="Документы" title="Папки под замком" />
      <section className="mb-card mb-8 grid overflow-hidden bg-deep text-cream md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 p-6 md:p-10">
          <h2 className="mb-display text-[28px] md:text-[40px]">Защищенное хранилище пока не подключено</h2>
          <p className="mt-4 max-w-prose text-cream/85">
            Паспорта, сканы и номера документов нельзя хранить в памяти браузера — это небезопасно. Поэтому загрузка здесь выключена, пока не появится зашифрованное хранилище со входом по аккаунту.
          </p>
          <Link to="/settings" hash="integrations" className="mb-btn mt-5 mb-btn-light">Статус интеграций</Link>
        </div>
        <div className="relative w-full overflow-hidden h-64 md:h-full" style={{ background: "var(--ink)" }} role="img" aria-label="Хранилище не подключено"><Peeker shape="tall" eyes="lidded" look={[0, 0.5]} color="var(--peri)" className="absolute -bottom-10 left-1/2 h-[85%] -translate-x-1/2" /></div>
      </section>
      <h2 className="mb-4 text-2xl font-extrabold">Будущая структура</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {FOLDERS.map((f) => (
          <li key={f.t} className={`mb-card relative p-5 ${f.c}`}>
            <Lock className="absolute right-4 top-4 h-5 w-5" aria-hidden="true" />
            <p className="text-lg font-extrabold">{f.t}</p>
            <p className="text-sm">{f.d}</p>
            <p className="mt-4 text-[14px] font-bold uppercase tracking-wider">пусто · закрыто</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
