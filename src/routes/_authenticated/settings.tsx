import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/head";
import { CABINET_NAME, WEATHER_CITY } from "@/lib/profile";
import { KidsEditor } from "@/components/mb/kids-editor";
import { AccountPanel, ConnectionsPanel } from "@/components/mb/connections";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Настройки", "Расписание детей и личные подключения MindBloom для Елены."),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div>
      <h1 className="mb-4 text-[28px] font-bold leading-snug">Настройки</h1>
      <p className="mb-5 text-[15px] text-muted-foreground">{CABINET_NAME} · {WEATHER_CITY}</p>
      <div className="grid gap-5">

        <section
          id="kids"
          className="scroll-mt-6 py-2"
          aria-labelledby="kids-set-title"
        >
          <h2 id="kids-set-title" className="text-[20px] font-bold">
            Расписание детей
          </h2>
          <KidsEditor />
        </section>

        <section
          id="integrations"
          className="scroll-mt-6 border-t border-line py-4"
          aria-labelledby="int-title"
        >
          <h2 id="int-title" className="text-[20px] font-bold">
            Подключения
          </h2>
          <ConnectionsPanel />
          <p className="mt-4 text-[14px] text-muted-foreground">
            <b>Защищённое хранилище документов</b> — не подключено. Загрузка документов выключена.
          </p>
        </section>

        <section className="border-t border-line py-4" aria-labelledby="acc-title">
          <h2 id="acc-title" className="text-[20px] font-bold">
            Аккаунт
          </h2>
          <AccountPanel />
        </section>
      </div>
    </div>
  );
}
