import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageHead } from "@/lib/head";
import { supabase } from "@/integrations/supabase/client";
import { CURSOR_APPS_ORIGIN, isCursorAppsReturn } from "@/lib/social-auth";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/auth/bridge")({
  head: () => pageHead("Возврат в MindBloom", "Завершение входа и возврат в кабинет."),
  validateSearch: (s: Record<string, unknown>): { return_to?: string; next?: string } => ({
    ...(typeof s["return_to"] === "string" ? { return_to: s["return_to"] } : {}),
    ...(typeof s["next"] === "string" ? { next: oauthReturnPath(s["next"]) } : {}),
  }),
  component: AuthBridge,
});

/** After Google OAuth on the Lovable allowlisted host, hand the session back to Cursor Apps. */
function AuthBridge() {
  const search = Route.useSearch();
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const returnTo = (search.return_to ?? "").trim() || CURSOR_APPS_ORIGIN;
      if (!isCursorAppsReturn(returnTo)) {
        setErr("Некорректный адрес возврата.");
        return;
      }
      await new Promise((r) => setTimeout(r, 120));
      const { data, error } = await supabase.auth.getSession();
      if (cancelled) return;
      if (error || !data.session) {
        setErr("Сессия не найдена. Попробуйте войти ещё раз.");
        return;
      }
      // Prefer hash over query so tokens are less likely to hit logs/Referer.
      const url = new URL("/auth/callback", returnTo);
      url.hash = new URLSearchParams({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        next: search.next || "/",
      }).toString();
      window.location.replace(url.href);
    })();
    return () => {
      cancelled = true;
    };
  }, [search.return_to, search.next]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">{err ? "Не удалось завершить вход" : "Возвращаем в MindBloom…"}</h1>
        {err ? (
          <p className="mt-3 text-muted-foreground">
            {err}{" "}
            <a className="font-bold underline" href={`${CURSOR_APPS_ORIGIN}/auth`}>
              Открыть вход
            </a>
          </p>
        ) : (
          <p className="mt-3 text-muted-foreground">Секунду — открываем кабинет.</p>
        )}
      </div>
    </main>
  );
}
