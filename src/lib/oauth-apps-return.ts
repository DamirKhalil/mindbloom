/**
 * Cross-site OAuth session forwarding to Cursor Apps was removed.
 * Tokens must never leave the origin that issued the session.
 */
export function onLovableAppHost() {
  return false;
}

export async function forwardOAuthSessionToApps(): Promise<boolean> {
  return false;
}
