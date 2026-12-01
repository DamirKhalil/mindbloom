import { supabase } from "@/integrations/supabase/client";
import { CURSOR_APPS_ORIGIN, LOVABLE_APP_ORIGIN } from "@/lib/social-auth";

/** True when this page is running on the Lovable publish host (OAuth allowlisted). */
export function onLovableAppHost() {
  if (typeof window === "undefined") return false;
  try {
    return window.location.origin === LOVABLE_APP_ORIGIN;
  } catch {
    return false;
  }
}

/**
 * After Google OAuth finishes on the Lovable host, forward tokens to Cursor Apps.
 * Safe no-op when not on Lovable or when there is nothing to forward.
 */
export async function forwardOAuthSessionToApps(): Promise<boolean> {
  if (typeof window === "undefined" || !onLovableAppHost()) return false;

  const params = new URLSearchParams(window.location.search);
  const returnTo = (params.get("return_to") || "").trim();
  if (!returnTo.startsWith(`${CURSOR_APPS_ORIGIN}/`)) return false;

  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  let access = hash.get("access_token") || params.get("access_token");
  let refresh = hash.get("refresh_token") || params.get("refresh_token");

  if (!access || !refresh) {
    // Supabase may already have consumed the URL hash into a local session.
    const { data } = await supabase.auth.getSession();
    access = data.session?.access_token ?? null;
    refresh = data.session?.refresh_token ?? null;
  }
  if (!access || !refresh) return false;

  const next = hash.get("next") || params.get("next") || "/";
  const out = new URL("/auth/callback", CURSOR_APPS_ORIGIN);
  out.hash = new URLSearchParams({
    access_token: access,
    refresh_token: refresh,
    next,
  }).toString();
  window.location.replace(out.href);
  return true;
}
