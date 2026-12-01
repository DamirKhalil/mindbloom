import { afterEach, expect, it, vi } from "vitest";
import { CONNECTORS, googleOAuthError } from "@/lib/google-config";
import { waitForGoogleOAuth } from "@/lib/google-oauth-client";
afterEach(() => vi.useRealTimers());
it("requests only Gmail read-only, without profile, send or modify", () => {
  expect(CONNECTORS.google_mail.scopes).toEqual(["https://www.googleapis.com/auth/gmail.readonly"]);
});
it("requests only Calendar read-only, without profile or write", () => {
  expect(CONNECTORS.google_calendar.scopes).toEqual(["https://www.googleapis.com/auth/calendar.readonly"]);
});
it("ignores other origins, products and popups until the matching completion", async () => {
  const popup = { closed: false, close: vi.fn() } as unknown as Window;
  const waiter = waitForGoogleOAuth(popup, "google_mail");
  const done = vi.fn(); waiter.promise.then(done);
  const send = (origin: string, source: Window, connectorId: string) => window.dispatchEvent(new MessageEvent("message", { origin, source, data: { type: "appUserConnectorOAuthComplete", connectorId, code: "one-time-test-code" } }));
  send("https://outside.invalid", popup, "google_mail");
  send(window.location.origin, window, "google_mail");
  send(window.location.origin, popup, "google_calendar");
  await Promise.resolve(); expect(done).not.toHaveBeenCalled();
  send(window.location.origin, popup, "google_mail");
  expect(await waiter.promise).toBe("one-time-test-code");
});
it("reports permission denial without leaking callback content", async () => {
  const popup = { closed: false, close: vi.fn() } as unknown as Window;
  const waiter = waitForGoogleOAuth(popup, "google_calendar");
  window.dispatchEvent(new MessageEvent("message", { origin: window.location.origin, source: popup, data: { type: "appUserConnectorOAuthFailed", connectorId: "google_calendar", error: "access_denied" } }));
  await expect(waiter.promise).rejects.toThrow("не разрешили доступ");
});
it("bounds a popup that never completes and removes its listeners", async () => {
  vi.useFakeTimers();
  const popup = { closed: false, close: vi.fn() } as unknown as Window;
  const waiter = waitForGoogleOAuth(popup, "google_mail");
  const error = expect(waiter.promise).rejects.toThrow("вовремя");
  await vi.advanceTimersByTimeAsync(120000); await error;
  expect(popup.close).toHaveBeenCalledOnce(); expect(vi.getTimerCount()).toBe(0);
});
it("reports missing offline access as no key, not a usable connection", async () => {
  const popup = { closed: false, close: vi.fn() } as unknown as Window;
  const waiter = waitForGoogleOAuth(popup, "google_mail");
  window.dispatchEvent(new MessageEvent("message", { origin: window.location.origin, source: popup, data: { type: "appUserConnectorOAuthComplete", connectorId: "google_mail", code: null } }));
  expect(await waiter.promise).toBeNull();
});
it("maps exact client and redirect failures without echoing raw provider text", () => {
  expect(googleOAuthError(new Error("client_not_found"))).toContain("Клиент Google");
  expect(googleOAuthError(new Error("redirect_uri_mismatch"))).toContain("адрес возврата");
  expect(googleOAuthError(new Error("sensitive arbitrary body"))).not.toContain("sensitive");
});