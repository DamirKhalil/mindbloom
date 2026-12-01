import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host — Google OAuth broker and allowlisted redirects live there. */
export const LOVABLE_APP_ORIGIN = "https://mindbloom-elena.lovable.app";
/** Published Cursor Apps host for MindBloom. */
export const CURSOR_APPS_ORIGIN = "https://mindbloom.apps.grok.bot";

const OAUTH_MESSAGE_ORIGINS = ["https://oauth.lovable.app", "https://lovable.dev"] as const;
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
 * Open the OAuth broker with an explicit opener link.
 * Modern browsers default window.open to noopener, which breaks web_message postMessage.
 */
function openOAuthWindow(url: string): Window | null {
  // Feature string must include noopener=false or opener is null and tokens never return.
  if (isAppleTouchDevice()) {
    return window.open(url, "_blank", "noopener=false,noreferrer=false");
  }
  return window.open(
    url,
    "mindbloom-oauth",
    "width=520,height=720,noopener=false,noreferrer=false",
  );
}

/**
 * Stay on Cursor Apps: open the Lovable OAuth broker with web_message,
 * receive tokens via postMessage, and never navigate the main window to Lovable.
 */
async function signInOnCursorApps(provider: "google" | "lovable", nextPath = "/") {
  if (provider === "lovable") {
    return { error: new Error("На этом адресе войдите через Google или почту.") };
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
    // Must be allowlisted (apps.grok.bot is not). Tokens return via postMessage.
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

  const popup = openOAuthWindow(url);
  if (!popup) {
    removeListener();
    return {
      error: new Error(
        "Браузер заблокировал окно входа. Разрешите всплывающие окна для MindBloom и нажмите Google ещё раз.",
      ),
    };
  }

  // Do NOT poll popup.closed — Safari/iOS often reports closed=true while the tab is open,
  // which cancels the listener before tokens arrive ("You can close this window" with no return).

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error("Время входа истекло. Вернитесь во вкладку MindBloom и попробуйте ещё раз.")),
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
    return {
      tokens: { access_token: data.access_token, refresh_token: data.refresh_token },
      error: null,
    };
  } catch (e) {
    return { error: e instanceof Error ? e : new Error(String(e)) };
  } finally {
    removeListener();
    if (timeoutId) clearTimeout(timeoutId);
    // Don't force-close on iOS — the tab shows "You can close this window".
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
) {
  if (onCursorAppsHost()) {
    return signInOnCursorApps(provider, nextPath);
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
