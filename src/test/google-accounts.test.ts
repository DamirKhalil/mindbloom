import { beforeEach, expect, it, vi } from "vitest";
import { fakeDb } from "./fake-db";
const h = vi.hoisted(() => ({ db: null as unknown as ReturnType<typeof import("./fake-db").fakeDb>, call: vi.fn(), authorize: vi.fn(), revoke: vi.fn() }));
vi.mock("@/integrations/lovable/appUserConnector", () => ({
  callAsAppUser: h.call, authorizeAppUserOAuth: h.authorize, disconnectAppUser: h.revoke, exchangeAppUserOAuthCode: vi.fn(),
  appUserReconnectRequired: async (r: Response) => r.status === 401 && String(((await r.clone().json().catch(() => ({}))) as { type?: string }).type ?? "").startsWith("credential_"),
}));
vi.mock("@/lib/connectionKeyCrypto.server", () => ({ encryptConnectionKey: (s: string) => `enc:${s}`, decryptConnectionKey: (s: string) => s.slice(4) }));
vi.mock("@/integrations/supabase/client.server", () => ({ get supabaseAdmin() { return h.db; } }));
import { completeAuthorization, createGoogleEvent, ensureAccounts, googleEventId, startAuthorization } from "@/lib/google.server";
import { CALENDAR_EVENTS, CALENDAR_READ } from "@/lib/google-config";

const ELENA = "d4300000-0000-4000-8000-000000000001";
const OTHER = "87c30000-0000-4000-8000-000000000002";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function seedFamily() {
  h.db = fakeDb({
    google_accounts: [
      { id: "acc-e", user_id: ELENA, label: "Елена", expected_email: "elena@gmail.com", is_legacy: true, sort: 0 },
      { id: "acc-d", user_id: ELENA, label: "Дамир", expected_email: "damir@gmail.com", is_legacy: false, sort: 1 },
      { id: "acc-x", user_id: OTHER, label: "Чужой", expected_email: "x@gmail.com", is_legacy: true, sort: 0 },
    ],
    google_account_links: [
      { id: "l1", user_id: ELENA, account_id: "acc-e", connector_id: "google_calendar", gateway_app_user_id: ELENA, connection_key_ciphertext: "enc:lovack_elena", scopes: [CALENDAR_READ], verified_email: "elena@gmail.com", status: "connected", error: null },
    ],
  });
}
const deps = (email: string, key = "lovack_new") => ({ exchange: vi.fn(async () => ({ connectionAPIKey: key, connectorId: "google_calendar" })), email: vi.fn(async () => email), revoke: h.revoke });
const elenaLink = () => h.db.tables["google_account_links"]!.find((l) => l["account_id"] === "acc-e")!;

beforeEach(() => {
  vi.clearAllMocks();
  process.env["GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY"] = "client-test";
  h.authorize.mockResolvedValue({ authorizationUrl: "https://accounts.google.com/x", sessionId: "s" });
  h.revoke.mockResolvedValue(undefined);
  seedFamily();
});

it("migrates a pre-slot connection once into a default slot under the original gateway identity", async () => {
  h.db = fakeDb({ app_user_connections: [{ user_id: OTHER, connector_id: "google_mail", connection_key_ciphertext: "enc:lovack_old" }], connector_status: [{ user_id: OTHER, connector_id: "google_mail", status: "connected" }] });
  await ensureAccounts(OTHER); await ensureAccounts(OTHER);
  expect(h.db.tables["google_accounts"]).toHaveLength(1);
  expect(h.db.tables["google_account_links"]).toEqual([expect.objectContaining({ gateway_app_user_id: OTHER, connection_key_ciphertext: "enc:lovack_old", status: "connected" })]);
  expect(h.db.tables["app_user_connections"]).toHaveLength(1); // legacy row untouched
});

it("authorizes each attempt under a fresh gateway identity, never the login id", async () => {
  const r = await startAuthorization(ELENA, "acc-d", "google_calendar", false, "https://app/return");
  const appUserId = h.authorize.mock.calls[0]![0].appUserId;
  expect(appUserId).not.toBe(ELENA);
  expect(h.db.tables["google_oauth_attempts"]![0]).toMatchObject({ id: r.attemptId, user_id: ELENA, account_id: "acc-d", gateway_app_user_id: appUserId, scopes: [CALENDAR_READ] });
});

it("rejects starting on another login's slot", async () => {
  await expect(startAuthorization(ELENA, "acc-x", "google_calendar", false, "https://app/return")).rejects.toThrow("не найден");
  expect(h.authorize).not.toHaveBeenCalled();
});

it("wrong Google account: revokes the new grant and leaves Elena's connection untouched", async () => {
  const { attemptId } = await startAuthorization(ELENA, "acc-e", "google_calendar", false, "https://app/return");
  const r = await completeAuthorization(ELENA, attemptId, "google_calendar", "code", deps("damir@gmail.com"));
  expect(r.ok).toBe(false);
  expect(h.revoke).toHaveBeenCalledWith(expect.objectContaining({ connectionAPIKey: "lovack_new" }));
  expect(elenaLink()).toMatchObject({ connection_key_ciphertext: "enc:lovack_elena", gateway_app_user_id: ELENA, status: "connected" });
});

it("Damir's correct consent is stored in his slot only, with his verified address", async () => {
  const { attemptId } = await startAuthorization(ELENA, "acc-d", "google_calendar", false, "https://app/return");
  const r = await completeAuthorization(ELENA, attemptId, "google_calendar", "code", deps("Damir@GoogleMail.com", "lovack_damir"));
  expect(r).toEqual({ ok: true, email: "damir@gmail.com" });
  const d = h.db.tables["google_account_links"]!.find((l) => l["account_id"] === "acc-d")!;
  expect(d).toMatchObject({ connection_key_ciphertext: "enc:lovack_damir", verified_email: "damir@gmail.com" });
  expect(d["gateway_app_user_id"]).not.toBe(ELENA);
  expect(elenaLink()["connection_key_ciphertext"]).toBe("enc:lovack_elena");
  expect(h.revoke).not.toHaveBeenCalled();
});

it("attempts are single-use and bound to their owner and product", async () => {
  const { attemptId } = await startAuthorization(ELENA, "acc-d", "google_calendar", false, "https://app/return");
  expect((await completeAuthorization(OTHER, attemptId, "google_calendar", "code", deps("damir@gmail.com"))).ok).toBe(false);
  expect((await completeAuthorization(ELENA, attemptId, "google_mail", "code", deps("damir@gmail.com"))).ok).toBe(false);
  expect((await completeAuthorization(ELENA, attemptId, "google_calendar", "code", deps("damir@gmail.com"))).ok).toBe(true);
  expect((await completeAuthorization(ELENA, attemptId, "google_calendar", "code", deps("damir@gmail.com"))).ok).toBe(false);
});

it("reconnecting Elena with the right account swaps the key and revokes the old one after saving", async () => {
  const { attemptId } = await startAuthorization(ELENA, "acc-e", "google_calendar", true, "https://app/return");
  expect((await completeAuthorization(ELENA, attemptId, "google_calendar", "code", deps("elena@gmail.com", "lovack_e2"))).ok).toBe(true);
  expect(elenaLink()).toMatchObject({ connection_key_ciphertext: "enc:lovack_e2", scopes: [CALENDAR_READ, CALENDAR_EVENTS] });
  expect(h.revoke).toHaveBeenCalledWith(expect.objectContaining({ connectionAPIKey: "lovack_elena" }));
});

const EV = { idempotencyKey: "0f8e2b5c-1d3a-4c6b-9e7f-112233445566", accountId: "acc-e", calendarId: "elena@gmail.com", title: "Стоматолог", date: "2026-12-02", start: "10:00", end: "11:00", timeZone: "Europe/Madrid" };
function grantWrite(role = "owner") {
  elenaLink()["scopes"] = [CALENDAR_READ, CALENDAR_EVENTS];
  h.db.tables["account_calendars"] = [{ user_id: ELENA, account_id: "acc-e", calendar_id: "elena@gmail.com", access_role: role, summary: "Елена" }];
}

it("read-only connections cannot create events", async () => {
  const r = await createGoogleEvent(ELENA, EV);
  expect(r).toMatchObject({ ok: false, needsWrite: true });
  expect(h.call).not.toHaveBeenCalled();
});

it("refuses calendars the account can only read or that belong to another slot", async () => {
  grantWrite("reader");
  expect((await createGoogleEvent(ELENA, EV)).ok).toBe(false);
  grantWrite();
  expect((await createGoogleEvent(ELENA, { ...EV, calendarId: "damir@gmail.com" })).ok).toBe(false);
  expect((await createGoogleEvent(ELENA, { ...EV, accountId: "acc-x" }).catch((e: Error) => ({ ok: false, error: e.message }))).ok).toBe(false);
  expect(h.call).not.toHaveBeenCalled();
});

it("saves once with a deterministic id; a retry never creates a second event", async () => {
  grantWrite();
  h.call.mockResolvedValueOnce(json({ id: googleEventId(EV.idempotencyKey), htmlLink: "https://cal/e" }));
  expect(await createGoogleEvent(ELENA, EV)).toMatchObject({ ok: true, duplicate: false });
  const req = h.call.mock.calls[0]![0];
  expect(req.path).toContain("sendUpdates=none");
  expect(JSON.parse(req.init.body)).toMatchObject({ id: googleEventId(EV.idempotencyKey), start: { dateTime: "2026-12-02T10:00:00", timeZone: "Europe/Madrid" }, end: { dateTime: "2026-12-02T11:00:00" } });
  expect(JSON.parse(req.init.body).attendees).toBeUndefined();
  expect(await createGoogleEvent(ELENA, EV)).toMatchObject({ ok: true, duplicate: true });
  expect(h.call).toHaveBeenCalledTimes(1);
});

it("after a lost response, Google's 409 for the same id is confirmed instead of duplicated", async () => {
  grantWrite();
  h.call.mockResolvedValueOnce(json({ error: "duplicate" }, 409)).mockResolvedValueOnce(json({ id: "x", htmlLink: "https://cal/e", status: "confirmed" }));
  expect(await createGoogleEvent(ELENA, EV)).toMatchObject({ ok: true });
  expect(h.call.mock.calls[1]![0].path).toContain(`/events/${googleEventId(EV.idempotencyKey)}`);
});

it("a Google error is never reported as saved and can be retried", async () => {
  grantWrite();
  h.call.mockResolvedValueOnce(json({ error: "boom" }, 500)).mockResolvedValueOnce(json({ htmlLink: "https://cal/e" }));
  expect((await createGoogleEvent(ELENA, EV)).ok).toBe(false);
  expect(h.db.tables["google_event_writes"]![0]!["status"]).toBe("failed");
  expect((await createGoogleEvent(ELENA, EV)).ok).toBe(true);
});

it("a revoked write scope asks for permission again instead of saving", async () => {
  grantWrite();
  h.call.mockResolvedValueOnce(json({ type: "credential_scopes_stale" }, 401));
  const r = await createGoogleEvent(ELENA, EV);
  expect(r.ok).toBe(false);
  expect(elenaLink()["status"]).toBe("reconnect");
});
