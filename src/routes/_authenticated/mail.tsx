import { createFileRoute, Link } from "@tanstack/react-router";
import { Peeker } from "@/components/mb/peeker";
import { pageHead } from "@/lib/head";
import { PageHeader } from "@/components/mb/ui";
import { GoogleMailList, useSynced } from "@/components/mb/google-data";

export const Route = createFileRoute("/_authenticated/mail")({
  head: () => pageHead("Почта", "Последние письма из подключённого Gmail."),
  component: MailPage,
});

function MailPage() {
  const q = useSynced();
  const linked = q.data?.status.some((s) => s.connector_id === "google_mail" && s.status !== "disconnected");
  return (
    <div>
      <PageHeader kicker="Письма" title="Почта" />
      <GoogleMailList />
      {q.isSuccess && !linked && (
        <section className="grid overflow-hidden rounded-[32px] border border-line bg-card md:grid-cols-[minmax(0,1fr)_44%]">
          <div className="min-w-0 p-6 md:p-12">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Письма</p>
            <h2 className="mb-display mt-2 text-[30px] md:text-[42px]">Почта пока не подключена</h2>
            <p className="mt-4 max-w-prose text-lg leading-relaxed">
              Здесь нет писем: ваш Gmail ещё не подключён, поэтому кабинет ничего не показывает и ничего не читает.
            </p>
            <p className="mt-3 max-w-prose text-[15px] text-muted-foreground leading-relaxed">
              Подключение — только чтение: последние письма за 7 дней, без отправки и изменений.
            </p>
            <Link to="/settings" hash="integrations" className="mb-btn mb-btn-lg mb-btn-primary mt-8">
              Открыть подключения
            </Link>
          </div>
          <div
            className="relative h-[280px] w-full overflow-hidden md:h-full md:min-h-[340px]"
            style={{ background: "var(--coral)" }}
            role="img"
            aria-label="Почта не подключена"
          >
            <Peeker
              shape="dome"
              eyes="sleepy"
              color="var(--coral)"
              className="absolute -bottom-10 left-1/2 h-[85%] -translate-x-1/2"
            />
          </div>
        </section>
      )}
    </div>
  );
}
