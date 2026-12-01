import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host — Google OAuth broker and allowlisted redirects live there. */
export const LOVABLE_APP_ORIGIN = "https://mindbloom-elena.lovable.app";
/** Published Cursor Apps host for MindBloom. */
export const CURSOR_APPS_ORIGIN = "https://mindbloom.apps.grok.bot";

const OAUTH_MESSAGE_ORIGINS = [
  "https://oauth.lovable.app",
  "https://lovable.dev",
  LOVABLE_APP_ORIGIN,
] as const;
const OAUTH_STATE_KEY = "mb_oauth_state";
const OAUTH_NEXT_KEY = "mb_oauth_next";
const POPUP_TIMEOUT_MS = 300_000;

export function onCursorAppsHost() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "apps.grok.bot" || host.endsWith(".apps.grok.bot");
}

/** Only the published MindBloom Apps origin — never arbitrary *.apps.grok.bot hosts. */
export function isCursorAppsReturn(url: string) {
  try {
    return new URL(url).origin === CURSOR_APPS_ORIGIN;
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

function isAppleTouchDevice() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}

type OAuthMsg = {
  access_token?: string;
  refresh_token?: string;
  state?: string;
  error?: string;
  error_description?: string;
};

function readOAuthMessage(data: unknown): OAuthMsg | null {
  if (!data || typeof data !== "object") return null;
  const envelope = data as { type?: string; response?: OAuthMsg } & OAuthMsg;
  if (envelope.type === "authorization_response") return envelope.response ?? envelope;
  if (envelope.access_token || envelope.error) return envelope;
  return null;
}

/**
 * Open a blank window in the same user-gesture turn (required on iOS Safari).
 * Call this synchronously from the click handler BEFORE any await.
 */
export function openAuthPopup(): Window | null {
  // Match the Google-connect pattern: blank window first, then navigate.
  // Avoid noreferrer/noopener — otherwise oauth.lovable.app cannot postMessage back.
  const popup = window.open("", "mindbloom-oauth", "width=520,height=720");
  if (!popup || popup === window) return null;
  try {
    popup.document.write(
      "<!doctype html><title>MindBloom</title><body style='font-family:sans-serif;padding:24px'>Открываем вход Google…</body>",
    );
    popup.document.close();
  } catch {
    /* cross-write may fail; location assign still works */
  }
  return popup;
}

/**
 * Stay on Cursor Apps: navigate a pre-opened popup to the Lovable OAuth broker
 * with web_message, receive tokens via postMessage on this window.
 */
async function signInOnCursorApps(
  provider: "google" | "lovable",
  nextPath = "/",
  popup: Window | null,
) {
  if (provider === "lovable") {
    return { error: new Error("На этом адресе войдите через Google или почту.") };
  }
  if (!popup || popup.closed || popup === window) {
    return {
      error: new Error(
        "Браузер заблокировал окно входа. Разрешите всплывающие окна для MindBloom и нажмите Google ещё раз. Или войдите по почте.",
      ),
    };
  }

  const state = randomState();
  try {
    sessionStorage.setItem(OAUTH_STATE_KEY, state);
    sessionStorage.setItem(OAUTH_NEXT_KEY, nextPath || "/");
  } catch {
    /* private mode — still try */
  }

  const params = new URLSearchParams({
    provider,
    // apps.grok.bot is not allowlisted; tokens return via postMessage to this window.
    redirect_uri: LOVABLE_APP_ORIGIN,
    state,
    response_mode: "web_message",
  });
  const url = `${brokerUrl()}?${params.toString()}`;

  let removeListener = () => {};
  const messagePromise = new Promise<OAuthMsg>((resolve) => {
    const onMessage = (e: MessageEvent) => {
      if (!OAUTH_MESSAGE_ORIGINS.includes(e.origin as (typeof OAUTH_MESSAGE_ORIGINS)[number])) return;
      const msg = readOAuthMessage(e.data);
      if (!msg) return;
      removeListener();
      resolve(msg);
    };
    removeListener = () => window.removeEventListener("message", onMessage);
    window.addEventListener("message", onMessage);
  });

  try {
    popup.location.href = url;
  } catch {
    removeListener();
    return { error: new Error("Не удалось открыть окно Google. Попробуйте ещё раз или войдите по почте.") };
  }

  // Never poll popup.closed on Safari — it false-fires and cancels the listener.

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () =>
        reject(
          new Error(
            "Время входа истекло. Вернитесь во вкладку MindBloom (не оставайтесь на oauth.lovable.app) и попробуйте ещё раз, либо войдите по почте.",
          ),
        ),
      POPUP_TIMEOUT_MS,
    );
  });

  try {
    const data = await Promise.race([messagePromise, timeoutPromise]);
    if (data.state && data.state !== state) return { error: new Error("Неверный ответ входа") };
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
    try {
      sessionStorage.removeItem(OAUTH_STATE_KEY);
      sessionStorage.removeItem(OAUTH_NEXT_KEY);
    } catch {
      /* ignore */
    }
    try {
      window.focus();
    } catch {
      /* ignore */
    }
    return {
      tokens: { access_token: data.access_token, refresh_token: data.refresh_token },
      error: null,
    };
  } catch (e) {
    return { error: e instanceof Error ? e : new Error(String(e)) };
  } finally {
    removeListener();
    if (timeoutId) clearTimeout(timeoutId);
    if (!isAppleTouchDevice()) {
      try {
        popup.close();
      } catch {
        /* ignore */
      }
    }
  }
}

function redirectUri(nextPath: string) {
  return new URL(nextPath || "/", window.location.origin).href;
}

const lovableAuth = createLovableAuth({
  oauthBrokerUrl: typeof window === "undefined" ? "/~oauth/initiate" : brokerUrl(),
});

export async function signInWithSocial(
  provider: Extract<OAuthProvider, "google" | "lovable">,
  nextPath = "/",
  popup: Window | null = null,
) {
  if (onCursorAppsHost()) {
    return signInOnCursorApps(provider, nextPath, popup ?? openAuthPopup());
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
