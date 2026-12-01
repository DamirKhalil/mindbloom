import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Compass, FolderLock, Grid2x2, Mail, Plus, Settings, StickyNote, Sun, ListChecks, School } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuickAdd } from "./quick-add";
import {
  confirmImport,
  declineImport,
  exitDemoMode,
  isDemoMode,
  refreshIfIdle,
  resetStore,
  retryCloud,
  retrySave,
  startCloud,
  startDemo,
  useStoreState,
} from "@/lib/store";
import { isDemoFlagSet } from "@/lib/demo-flag";

const NAV = [
  { to: "/", label: "Сегодня", icon: Sun },
  { to: "/calendar", label: "Календарь", icon: CalendarDays },
  { to: "/tasks", label: "Задачи", icon: ListChecks },
  { to: "/mail", label: "Почта", icon: Mail },
  { to: "/notes", label: "Заметки", icon: StickyNote },
  { to: "/trips", label: "Поездки", icon: Compass },
  { to: "/documents", label: "Документы", icon: FolderLock },
  { to: "/settings", label: "Настройки", icon: Settings },
] as const;

const EXTRA = [
  { to: "/holidays", label: "Школьные выходные", icon: School },
] as const;

const linkCls =
  "flex min-h-13 items-center gap-3 rounded-2xl px-4 text-[18px] font-semibold text-cream transition-colors hover:bg-cream/10 focus-visible:outline-3 focus-visible:outline-chartreuse";
const activeCls = "bg-cream! text-ink!";

export function AppShell({ children }: { children: ReactNode }) {
  const { open } = useQuickAdd();
  const st = useStoreState();
  const ready = st.status === "ready";
  useEffect(() => {
    if (isDemoFlagSet()) {
      startDemo();
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) void startCloud(data.user.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((ev, session) => {
      if (ev === "SIGNED_OUT") resetStore();
      else if (session?.user) void startCloud(session.user.id);
    });
    const onVis = () => {
      if (document.visibilityState === "visible") void refreshIfIdle();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      sub.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-chartreuse focus:px-4 focus:py-2 focus:font-bold">
        К содержимому
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col bg-navy px-3 py-6 text-cream lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-2 rounded-2xl px-2" aria-label="MindBloom — на главную">
          <span className="text-[30px] font-extrabold text-cream">MindBloom</span>
        </Link>
        <nav aria-label="Основная навигация" className="grid gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={linkCls} activeProps={{ className: activeCls }} activeOptions={{ exact: to === "/" }}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <p className="mb-2 mt-6 px-4 text-[14px] font-bold uppercase tracking-[0.06em] text-cream/75">Быстро</p>
        <nav aria-label="Быстрый доступ" className="grid gap-1">
          {EXTRA.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={linkCls + " text-[16px]!"} activeProps={{ className: activeCls }}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <button type="button" onClick={() => open()} className="mb-btn mt-auto bg-chartreuse text-ink">
          <Plus className="h-5 w-5" aria-hidden="true" /> Записать
        </button>
      </aside>

      <main id="main" className="px-4 pb-32 pt-6 sm:px-6 lg:ml-[232px] lg:px-10 lg:pb-16 lg:pt-8">
        <div className="mx-auto max-w-[1180px]">
          {isDemoMode() && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-chartreuse/40 px-4 py-3 font-semibold"
            >
              <span>Демонстрация на тестовых данных — без вашего аккаунта и без Google.</span>
              <a
                href="/auth"
                className="mb-btn bg-card text-[15px]"
                onClick={() => exitDemoMode()}
              >
                Выйти из демо
              </a>
            </div>
          )}
          {st.notice && !isDemoMode() && (
            <p role="status" className="mb-4 rounded-2xl bg-paper p-3 font-semibold">
              {st.notice}
            </p>
          )}
          {st.save === "failed" && (
            <div role="alert" className="mb-4 grid gap-2 rounded-2xl bg-coral p-3 font-semibold sm:flex sm:items-center sm:justify-between">
              <span>{st.saveError}</span>
              <button type="button" className="mb-btn mb-btn-primary shrink-0" onClick={() => void retrySave()}>Повторить</button>
            </div>
          )}
          {ready && st.pendingImport && (
            <div role="region" aria-label="Старые записи в этом браузере" className="mb-4 grid gap-2 rounded-2xl bg-paper p-4">
              <p className="font-semibold">В этом браузере есть старые записи ({st.pendingImport.count}), сохранённые до появления аккаунта. Добавить их в ваш аккаунт? Повторно это не предложим.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="mb-btn mb-btn-primary" onClick={() => void confirmImport()}>Добавить в мой аккаунт</button>
                <button type="button" className="mb-btn bg-card" onClick={declineImport}>Не добавлять</button>
              </div>
            </div>
          )}
          {ready ? <div key={path} className="mb-enter">{children}</div>
            : st.status === "error" ? (
              <div role="alert" className="rounded-[28px] bg-card p-6">
                <p className="text-[20px] font-extrabold">{st.error}</p>
                <button type="button" className="mb-btn mb-btn-primary mt-4" onClick={retryCloud}>Повторить</button>
              </div>
            ) : <div className="h-[60vh]" aria-busy="true" aria-label="Загрузка данных аккаунта" />}
        </div>
      </main>

      <nav aria-label="Навигация" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-milk px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 lg:hidden">
        <ul className="grid grid-cols-5 items-end">
          <MobileItem to="/" label="Сегодня" icon={<Sun className="h-6 w-6" aria-hidden="true" />} exact />
          <MobileItem to="/calendar" label="Календарь" icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />} />
          <li className="flex justify-center">
            <button
              type="button"
              onClick={() => open()}
              aria-label="Записать"
              className="mb-btn mb-icon-btn -mt-7 h-16 w-16 mb-btn-primary"
            >
              <Plus className="h-7 w-7" aria-hidden="true" />
            </button>
          </li>
          <MobileItem to="/notes" label="Заметки" icon={<StickyNote className="h-6 w-6" aria-hidden="true" />} />
          <MobileItem to="/more" label="Еще" icon={<Grid2x2 className="h-6 w-6" aria-hidden="true" />} forceActive={MORE.some((m) => path.startsWith(m))} />
        </ul>
      </nav>
    </div>
  );
}

const MORE = ["/more", "/tasks", "/mail", "/trips", "/holidays", "/documents", "/settings"];

function MobileItem({ to, label, icon, exact, forceActive }: { to: "/" | "/calendar" | "/notes" | "/more"; label: string; icon: ReactNode; exact?: boolean; forceActive?: boolean }) {
  return (
    <li>
      <Link
        to={to}
        aria-label={label}
        title={label}
        activeOptions={{ exact: !!exact }}
        className={"flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[14px] font-bold" + (forceActive ? " bg-bloom text-primary-foreground" : "")}
        aria-current={forceActive ? "page" : undefined}
        activeProps={{ className: "bg-bloom text-primary-foreground" }}
      >
        {icon}
        {label === "Календарь" ? <><span className="min-[430px]:hidden">Даты</span><span className="hidden min-[430px]:inline">Календарь</span></> : label}
      </Link>
    </li>
  );
}

