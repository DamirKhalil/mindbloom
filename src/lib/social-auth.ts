import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host — Google OAuth broker and allowlisted redirects live there. */
export const LOVABLE_APP_ORIGIN = "https://mindbloom-elena.lovable.app";
/** Published Cursor Apps host for MindBloom. */
export const CURSOR_APPS_ORIGIN = "https://mindbloom.apps.grok.bot";

const OAUTH_MESSAGE_ORIGINS = ["https://oauth.lovable.app", "https://lovable.dev"] as const;
const POPUP_CHECK_MS = 500;
const POPUP_TIMEOUT_MS = 300_000;

export function onCursorAppsHost() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "apps.grok.bot" || host.endsWith(".apps.grok.bot");
}

export function isCursorAppsReturn(url: string) {
  try {
    const u = new URL(url);
    return (
      u.origin === CURSOR_APPS_ORIGIN ||
      u.hostname === "apps.grok.bot" ||
      u.hostname.endsWith(".apps.grok.bot")
    );
  } catch {
    return false;
  }
}

function brokerUrl() {
  return onCursorAppsHost() ? `${LOVABLE_APP_ORIGIN}/~oauth/initiate` : "/~oauth/initiate";
}

function randomState() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Stay on Cursor Apps: open the Lovable OAuth broker in a popup with web_message,
 * receive tokens via postMessage, and never navigate the main window to Lovable.
 */
async function signInOnCursorApps(provider: "google" | "lovable") {
  if (provider === "lovable") {
    return { error: new Error("На этом адресе войдите через Google или почту.") };
  }

  const state = randomState();
  const params = new URLSearchParams({
    provider,
    // Allowlisted Lovable origin — tokens come back via postMessage, not this URL.
    redirect_uri: LOVABLE_APP_ORIGIN,
    state,
    response_mode: "web_message",
  });
  const url = `${brokerUrl()}?${params.toString()}`;

  type OAuthMsg = {
    access_token?: string;
    refresh_token?: string;
    state?: string;
    error?: string;
    error_description?: string;
  };

  const messagePromise = new Promise<OAuthMsg>((resolve) => {
    const onMessage = (e: MessageEvent) => {
      if (!OAUTH_MESSAGE_ORIGINS.includes(e.origin as (typeof OAUTH_MESSAGE_ORIGINS)[number])) return;
      const data = e.data as { type?: string; response?: OAuthMsg } | null;
      if (!data || typeof data !== "object" || data.type !== "authorization_response") return;
      window.removeEventListener("message", onMessage);
      resolve(data.response ?? {});
    };
    window.addEventListener("message", onMessage);
  });

  const popup = window.open(url, "mindbloom-oauth", "width=520,height=720");
  if (!popup) {
    // Last resort: finish on Lovable bridge (needs /auth/bridge on that host) then bounce back.
    const bridge = new URL("/auth/bridge", LOVABLE_APP_ORIGIN);
    bridge.searchParams.set("return_to", window.location.origin);
    bridge.searchParams.set("next", "/");
    const fallback = new URLSearchParams({
      provider,
      redirect_uri: bridge.href,
      state: randomState(),
    });
    window.location.href = `${brokerUrl()}?${fallback.toString()}`;
    return { error: null, redirected: true as const };
  }

  let closedTimer: ReturnType<typeof setInterval> | undefined;
  const closedPromise = new Promise<never>((_, reject) => {
    closedTimer = setInterval(() => {
      if (popup.closed) reject(new Error("Вход отменён"));
    }, POPUP_CHECK_MS);
  });

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error("Время входа истекло. Попробуйте ещё раз.")),
      POPUP_TIMEOUT_MS,
    );
  });

  try {
    const data = await Promise.race([messagePromise, closedPromise, timeoutPromise]);
    if (data.state !== state) return { error: new Error("Неверный ответ входа") };
    if (data.error) {
      return { error: new Error(data.error_description ?? data.error ?? "Вход не удался") };
    }
    if (!data.access_token || !data.refresh_token) {
      return { error: new Error("Не получили токены входа") };
    }
    try {
      await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });
    } catch (e) {
      return { error: e instanceof Error ? e : new Error(String(e)) };
    }
    return {
      tokens: { access_token: data.access_token, refresh_token: data.refresh_token },
      error: null,
    };
  } catch (e) {
    return { error: e instanceof Error ? e : new Error(String(e)) };
  } finally {
    if (closedTimer) clearInterval(closedTimer);
    if (timeoutId) clearTimeout(timeoutId);
    try {
      popup.close();
    } catch {
      /* ignore */
    }
  }
}

function redirectUri(nextPath: string) {
  if (onCursorAppsHost()) {
    const bridge = new URL("/auth/bridge", LOVABLE_APP_ORIGIN);
    bridge.searchParams.set("return_to", window.location.origin);
    bridge.searchParams.set("next", nextPath || "/");
    return bridge.href;
  }
  return new URL(nextPath || "/", window.location.origin).href;
}

const lovableAuth = createLovableAuth({
  oauthBrokerUrl: typeof window === "undefined" ? "/~oauth/initiate" : brokerUrl(),
});

export async function signInWithSocial(
  provider: Extract<OAuthProvider, "google" | "lovable">,
  nextPath = "/",
) {
  if (onCursorAppsHost()) {
    return signInOnCursorApps(provider);
  }

  const result = await lovableAuth.signInWithOAuth(provider, {
    redirect_uri: redirectUri(nextPath),
  });

  if (result.redirected) return result;
  if (result.error) return result;

  try {
    await supabase.auth.setSession(result.tokens);
  } catch (e) {
    return { error: e instanceof Error ? e : new Error(String(e)) };
  }
  return result;
}
