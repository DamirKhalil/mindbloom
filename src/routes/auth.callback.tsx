import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageHead } from "@/lib/head";
import { supabase } from "@/integrations/supabase/client";
import { oauthReturnPath } from "@/lib/oauth-return-path";

type CallbackTokens = { access_token?: string; refresh_token?: string; next?: string };

function tokensFromHash(): CallbackTokens {
  if (typeof window === "undefined") return {};
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return {};
  const h = new URLSearchParams(raw);
  const access_token = h.get("access_token") ?? undefined;
  const refresh_token = h.get("refresh_token") ?? undefined;
  const nextRaw = h.get("next");
  const next = nextRaw ? oauthReturnPath(nextRaw) : undefined;
  return { access_token, refresh_token, next };
}

export const Route = createFileRoute("/auth/callback")({
  head: () => pageHead("Вход", "Завершение входа в MindBloom."),
  validateSearch: (s: Record<string, unknown>): CallbackTokens => ({
    ...(typeof s["access_token"] === "string" ? { access_token: s["access_token"] } : {}),
    ...(typeof s["refresh_token"] === "string" ? { refresh_token: s["refresh_token"] } : {}),
    ...(typeof s["next"] === "string" ? { next: oauthReturnPath(s["next"]) } : {}),
  }),
  component: AuthCallback,
});

/** Receives tokens from the OAuth bridge (hash preferred) and opens the cabinet. */
function AuthCallback() {
  const search = Route.useSearch();
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const fromHash = tokensFromHash();
      const access_token = fromHash.access_token || search.access_token;
      const refresh_token = fromHash.refresh_token || search.refresh_token;
      const next = fromHash.next || search.next || "/";

      // Drop secrets from the address bar as soon as we read them.
      if (typeof window !== "undefined" && (window.location.hash || window.location.search)) {
        window.history.replaceState(null, "", "/auth/callback");
      }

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
  }, [search.access_token, search.refresh_token, search.next]);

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
