import { createLovableAuth, type OAuthProvider } from "@lovable.dev/cloud-auth-js";
import { supabase } from "@/integrations/supabase/client";

/** Original Lovable publish host — Google OAuth broker and allowlisted redirects live there. */
export const LOVABLE_APP_ORIGIN = "https://mindbloom-elena.lovable.app";

function onCursorAppsHost() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "apps.grok.bot" || host.endsWith(".apps.grok.bot");
}

function brokerUrl() {
  return onCursorAppsHost()
    ? `${LOVABLE_APP_ORIGIN}/~oauth/initiate`
    : "/~oauth/initiate";
}

function redirectUri(nextPath: string) {
  // Cursor Apps is not on Lovable's OAuth allowlist; finish login on the Lovable site.
  const origin = onCursorAppsHost() ? LOVABLE_APP_ORIGIN : window.location.origin;
  return new URL(nextPath || "/", origin).href;
}

const lovableAuth = createLovableAuth({
  oauthBrokerUrl: typeof window === "undefined" ? "/~oauth/initiate" : brokerUrl(),
});

export async function signInWithSocial(
  provider: Extract<OAuthProvider, "google" | "lovable">,
  nextPath = "/",
) {
  const auth = onCursorAppsHost()
    ? createLovableAuth({ oauthBrokerUrl: brokerUrl() })
    : lovableAuth;

  const result = await auth.signInWithOAuth(provider, {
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
