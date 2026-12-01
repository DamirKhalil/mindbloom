import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host — Google OAuth broker and allowlisted redirects live there. */
export const LOVABLE_APP_ORIGIN = "https://mindbloom-elena.lovable.app";
/** Published Cursor Apps host for MindBloom. */
export const CURSOR_APPS_ORIGIN = "https://mindbloom.apps.grok.bot";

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

/**
 * Cursor Apps cannot be an OAuth redirect_uri (Lovable allowlist).
 * Full-page Google on the allowlisted Lovable host, then bounce back via oauth-return.html.
 * Popups fail on iPhone and leave users stuck on oauth.lovable.app.
 */
function signInOnCursorApps(provider: "google" | "lovable", nextPath = "/") {
  if (provider === "lovable") {
    return Promise.resolve({ error: new Error("На этом адресе войдите через Google или почту.") });
  }

  const state = randomState();
  try {
    sessionStorage.setItem("mb_oauth_state", state);
    sessionStorage.setItem("mb_oauth_next", nextPath || "/");
  } catch {
    /* ignore */
  }

  const returnTo = new URL("/auth/callback", CURSOR_APPS_ORIGIN);
  const bridge = new URL("/oauth-return.html", LOVABLE_APP_ORIGIN);
  bridge.searchParams.set("return_to", returnTo.href);

  const params = new URLSearchParams({
    provider,
    redirect_uri: bridge.href,
    state,
  });
  window.location.assign(`${brokerUrl()}?${params.toString()}`);
  return Promise.resolve({ error: null, redirected: true as const });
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
  _popup?: Window | null,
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

/** @deprecated kept for auth.tsx imports during transition */
export function openAuthPopup(): Window | null {
  return null;
}
