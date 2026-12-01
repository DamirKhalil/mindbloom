import { beforeEach, expect, it, vi } from "vitest";
import { fakeDb } from "./fake-db";
const h = vi.hoisted(() => ({ db: null as unknown as ReturnType<typeof import("./fake-db").fakeDb> }));
vi.mock("@/integrations/lovable/appUserConnector", () => ({ appUserReconnectRequired: vi.fn(), callAsAppUser: vi.fn(), authorizeAppUserOAuth: vi.fn(), disconnectAppUser: vi.fn(), exchangeAppUserOAuthCode: vi.fn() }));
vi.mock("@/lib/connectionKeyCrypto.server", () => ({ encryptConnectionKey: (s: string) => `enc:${s}`, decryptConnectionKey: (s: string) => s.slice(4) }));
vi.mock("@/integrations/supabase/client.server", () => ({ get supabaseAdmin() { return h.db; } }));
import { buildBrief } from "@/lib/google.server";
import { todayKey } from "@/lib/dates";

const U = "11111111-1111-4111-8111-111111111111";
const acc = (id: string, label: string, sort: number) => ({ id, user_id: U, label, expected_email: `${label}@example.com`, is_legacy: sort === 0, sort });
const lnk = (account_id: string, connector_id: string, status = "connected") => ({ id: `${account_id}-${connector_id}`, user_id: U, account_id, connector_id, gateway_app_user_id: account_id, connection_key_ciphertext: "enc:k", scopes: [], verified_email: `${account_id}@example.com`, status, error: null });
beforeEach(() => {
  h.db = fakeDb({
    google_accounts: [acc("A", "Елена", 0), acc("B", "Дамир", 1)],
    google_account_links: [lnk("A", "google_calendar"), lnk("A", "google_mail"), lnk("B", "google_calendar", "reconnect")],
    account_events: [{ user_id: U, account_id: "A", summary: "Школа", all_day: true, day_key: todayKey() }, { user_id: U, account_id: "B", summary: "Встреча Дамира", all_day: true, day_key: todayKey() }],
    account_messages: [{ user_id: U, account_id: "A", subject: "Счёт", unread: true }],
    user_items: [{ user_id: U, coll: "tasks", "data->>done": "false", data: { title: "Проверить расписание", done: false } }],
  });
});

it("combines accounts, names each one, and reports a per-account failure", async () => {
  const text = (await buildBrief(U))!;
  expect(text).toContain("— Елена");
  expect(text).toContain("— Дамир");
  expect(text).toMatch(/Дамир[\s\S]*⚠ Календарь не обновился: нужно подключить заново/);
  expect(text).toMatch(/Елена[\s\S]*Школа[\s\S]*Дамир/);
  expect(text).toContain("Встреча Дамира");
  expect(text).toContain("«Счёт»");
  expect(text).toMatch(/Дамир[\s\S]*Gmail не подключён/);
  expect(text).toContain("Проверить расписание");
  expect(h.db.tables["daily_briefs"]).toHaveLength(1);
});

it("does not acknowledge a failed brief write", async () => {
  h.db = fakeDb(h.db.tables, { failWrites: ["daily_briefs"] });
  await expect(buildBrief(U)).rejects.toThrow("сохранить");
});

it("does not create a brief when nothing is connected", async () => {
  h.db = fakeDb({ google_accounts: [acc("A", "Елена", 0)] });
  expect(await buildBrief(U)).toBeNull();
  expect(h.db.tables["daily_briefs"] ?? []).toHaveLength(0);
});
