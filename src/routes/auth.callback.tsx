import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageHead } from "@/lib/head";
import { supabase } from "@/integrations/supabase/client";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/auth/callback")({
  head: () => pageHead("Вход", "Завершение входа в MindBloom."),
  validateSearch: (s: Record<string, unknown>): { access_token?: string; refresh_token?: string; next?: string } => ({
    ...(typeof s["access_token"] === "string" ? { access_token: s["access_token"] } : {}),
    ...(typeof s["refresh_token"] === "string" ? { refresh_token: s["refresh_token"] } : {}),
    ...(typeof s["next"] === "string" ? { next: oauthReturnPath(s["next"]) } : {}),
  }),
  component: AuthCallback,
});

/** Receives tokens from the Lovable OAuth bridge and opens the cabinet on this host. */
function AuthCallback() {
  const { access_token, refresh_token, next = "/" } = Route.useSearch();
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!access_token || !refresh_token) {
        setErr("Нет токенов входа.");
        return;
      }
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (cancelled) return;
      if (error) {
        setErr(error.message || "Не удалось сохранить сессию.");
        return;
      }
      window.location.replace(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [access_token, refresh_token, next]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">{err ? "Вход не завершён" : "Открываем кабинет…"}</h1>
        {err ? (
          <p className="mt-3 text-muted-foreground">
            {err}{" "}
            <a className="font-bold underline" href="/auth">
              К форме входа
            </a>
          </p>
        ) : (
          <p className="mt-3 text-muted-foreground">Почти готово.</p>
        )}
      </div>
    </main>
  );
}
