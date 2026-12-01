import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { pageHead } from "@/lib/head";
import { enterDemoMode, startDemo } from "@/lib/store";

export const Route = createFileRoute("/demo")({
  ssr: false,
  head: () =>
    pageHead(
      "Демонстрация MindBloom",
      "Просмотр кабинета на вымышленных данных без входа в аккаунт.",
    ),
  component: DemoEntry,
});

function DemoEntry() {
  const navigate = useNavigate();
  useEffect(() => {
    enterDemoMode();
    startDemo();
    void navigate({ to: "/" });
  }, [navigate]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <p className="text-[18px] font-semibold text-ink" role="status">
        Открываем демонстрацию…
      </p>
    </main>
  );
}
