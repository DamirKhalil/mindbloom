import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/head";
import { PageHeader } from "@/components/mb/ui";

export const Route = createFileRoute("/_authenticated/more")({
  head: () => pageHead("Еще", "Все разделы кабинета."),
  component: MorePage,
});

const ITEMS = [
  { to: "/tasks", t: "Актуальные дела", c: "" },
  { to: "/mail", t: "Почта", c: "" },
  { to: "/trips", t: "Поездки", c: "" },
  { to: "/holidays", t: "Школьные выходные", c: "" },
  { to: "/documents", t: "Документы", c: "" },
  { to: "/settings", t: "Настройки", c: "" },
] as const;

function MorePage() {
  return (
    <div>
      <PageHeader kicker="Меню" title="Все разделы" />
      <nav aria-label="Все разделы">
        <ul className="grid gap-4 sm:grid-cols-2">
          {ITEMS.map((i) => (
            <li key={i.to}>
              <Link to={i.to} className={`mb-btn mb-btn-lg w-full justify-start rounded-[24px] ${i.c}`}>{i.t}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
