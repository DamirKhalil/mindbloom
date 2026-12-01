import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host (legacy). Not used for session hand-off anymore. */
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
  // Same-origin broker only — never send visitors (or tokens) through another host.
  return "/~oauth/initiate";
}

function redirectUri(nextPath: string) {
  return new URL(nextPath || "/", window.location.origin).href;
}

const lovableAuth = createLovableAuth({
  oauthBrokerUrl: typeof window === "undefined" ? "/~oauth/initiate" : brokerUrl(),
});

/**
 * Google / Lovable social sign-in stays on the current origin.
 * Cross-site token bounce to Cursor Apps was removed for security review.
 */
export async function signInWithSocial(
  provider: Extract<OAuthProvider, "google" | "lovable">,
  nextPath = "/",
  _popup?: Window | null,
) {
  if (onCursorAppsHost()) {
    if (provider !== "google") {
      return { error: new Error("На этом адресе войдите через Google, почту или демонстрацию.") };
    }
    // Prefer native Supabase OAuth on this host (no token relay to/from Lovable).
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: new URL("/auth/callback", window.location.origin).href,
        skipBrowserRedirect: false,
      },
    });
    if (error) {
      return {
        error: new Error(
          error.message?.trim() ||
            "Вход через Google на этом адресе пока недоступен. Откройте демонстрацию без входа.",
        ),
      };
    }
    if (data?.url) {
      window.location.assign(data.url);
      return { error: null, redirected: true as const };
    }
    return {
      error: new Error("Вход через Google на этом адресе пока недоступен. Откройте демонстрацию без входа."),
    };
  }

  if (provider === "lovable") {
    return { error: new Error("На этом адресе войдите через Google или почту.") };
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
