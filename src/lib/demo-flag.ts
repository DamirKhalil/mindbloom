/** sessionStorage + cookie keys for the preview cabinet (no cloud account). */
export const DEMO_FLAG_KEY = "mindbloom:demo-preview";
export const DEMO_COOKIE = "mindbloom_demo";

export function isDemoFlagSet(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (sessionStorage.getItem(DEMO_FLAG_KEY) === "1") return true;
  } catch {
    /* private mode */
  }
  try {
    return document.cookie.split(";").some((c) => c.trim().startsWith(`${DEMO_COOKIE}=1`));
  } catch {
    return false;
  }
}

export function setDemoFlag(): void {
  try {
    sessionStorage.setItem(DEMO_FLAG_KEY, "1");
  } catch {
    /* private mode */
  }
  try {
    document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=86400; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

export function clearDemoFlag(): void {
  try {
    sessionStorage.removeItem(DEMO_FLAG_KEY);
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}
