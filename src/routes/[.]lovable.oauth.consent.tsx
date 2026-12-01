import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { consentDecision, consentDetails } from "@/lib/oauth-consent";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  head: () => pageHead("Разрешение подключения", "Подключение внешнего приложения к вашему аккаунту MindBloom."),
  validateSearch: (s: Record<string, unknown>) => ({ authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "" }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("В ссылке нет запроса подключения. Начните подключение заново в ChatGPT.");
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error("Не удалось проверить вход. Попробуйте открыть подключение снова.");
    if (!data.session) throw redirect({ to: "/auth", search: { next: oauthReturnPath(location.href) } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.searchStr).get("authorization_id") ?? "";
    const details = await consentDetails(id);
    if ("redirect_url" in details) throw redirect({ href: details.redirect_url });
    return details;
  },
  pendingComponent: () => <main className="mx-auto max-w-lg px-5 py-12"><p role="status">Проверяю запрос подключения…</p></main>,
  errorComponent: ({ error }) => <main className="mx-auto max-w-lg px-5 py-12"><h1 className="text-[24px] font-bold">Подключение не завершено</h1><p role="alert" className="mt-4">{error instanceof Error ? error.message : "Не удалось проверить запрос подключения."}</p><a href="/auth" className="mt-4 inline-block underline">Войти в MindBloom</a></main>,
  component: ConsentPage,
});

function ConsentPage() {
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function decide(approve: boolean) {
    if (busy) return;
    setBusy(true); setError("");
    try { window.location.assign(await consentDecision(authorization_id, approve)); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Не удалось завершить подключение."); setBusy(false); }
  }
  async function switchAccount() {
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    if (error) { setError("Не удалось выйти из аккаунта."); setBusy(false); return; }
    window.location.assign(`/auth?next=${encodeURIComponent(`/.lovable/oauth/consent?authorization_id=${encodeURIComponent(authorization_id)}`)}`);
  }
  return <main className="mx-auto max-w-lg px-5 py-12 text-ink">
    <p className="text-[15px] font-semibold">MindBloom</p>
    <h1 className="mt-3 text-[26px] font-bold leading-snug">Подключить {details.client.name} к MindBloom?</h1>
    <div className="mt-6 border-y border-line py-4">
      <p className="break-words text-[15px]">Аккаунт: <b>{details.user.email}</b></p>
      <p className="mt-2 break-all text-[14px] text-muted-foreground">Возврат в приложение: {details.redirect_uri}</p>
    </div>
    <p className="mt-5">Приложение сможет читать, создавать, изменять и удалять ваши заметки и события MindBloom.</p>
    <ul className="mt-4 list-disc space-y-1 pl-5 text-[15px]">{details.scope.split(/\s+/).filter(Boolean).map(scope => <li key={scope}>{scope === "openid" ? "Подтверждение вашей личности" : scope === "email" ? "Адрес вашей почты" : scope === "profile" ? "Основные сведения профиля" : `Дополнительное разрешение: ${scope}`}</li>)}</ul>
    <p className="mt-4 text-[14px] text-muted-foreground">Только ваш аккаунт. Почта Google, расписание детей и другие разделы этим подключением не открываются. Права кабинета остаются в силе.</p>
    {error && <p role="alert" className="mt-4 text-[15px] text-destructive">{error}</p>}
    <div className="mt-6 flex flex-wrap gap-3">
      <Button className="mb-btn mb-btn-sm mb-btn-primary h-auto shadow-none" disabled={busy} onClick={() => decide(true)}>Разрешить</Button>
      <Button variant="secondary" className="mb-btn mb-btn-sm h-auto shadow-none" disabled={busy} onClick={() => decide(false)}>Отменить подключение</Button>
    </div>
    <Button variant="link" className="mt-4 h-auto whitespace-normal p-0 text-[14px]" disabled={busy} onClick={switchAccount}>Войти другим аккаунтом</Button>
  </main>;
}