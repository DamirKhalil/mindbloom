// Server-only Google family accounts. One MindBloom login owns several named account slots;
// each slot authorizes its own Google account under its own gateway identity, so connecting
// one account never replaces another. Reads are read-only; the only write is an explicitly
// reviewed calendar event in a calendar the chosen account may edit.
import { appUserReconnectRequired, authorizeAppUserOAuth, callAsAppUser, disconnectAppUser, exchangeAppUserOAuthCode } from "@/integrations/lovable/appUserConnector";
import { decryptConnectionKey, encryptConnectionKey } from "@/lib/connectionKeyCrypto.server";
import { addDays, todayKey, TZ } from "@/lib/dates";
import { messageText } from "@/lib/mail-text";
import { CALENDAR_EVENTS, CALENDAR_READ, CONNECTORS, normEmail, WRITE_SCOPES, type ConnectorId } from "./google-config";
export { CONNECTORS } from "./google-config";

export const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
const MAX_MESSAGES = 20;
const EVENT_PAGES = 4;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
function must<T>(r: { data: T; error: unknown }, msg: string): T {
  if (r.error) { console.error(msg, r.error); throw new Error(msg); }
  return r.data;
}

export class ReconnectError extends Error {}
export class GoogleError extends Error { constructor(public status: number, message: string) { super(message); } }

export type Account = { id: string; label: string; expected_email: string | null; is_legacy: boolean; sort: number };

/** Creates the default slot once and carries over the connection made before slots existed. */
export async function ensureAccounts(userId: string): Promise<Account[]> {
  const db = await admin();
  const rows = must(await db.from("google_accounts").select("id,label,expected_email,is_legacy,sort").eq("user_id", userId).order("sort"), "Не удалось загрузить аккаунты Google.");
  if (rows.length) return rows;
  const legacy = must(await db.from("app_user_connections").select("connector_id,connection_key_ciphertext").eq("user_id", userId), "Не удалось загрузить подключения.");
  const { data: acc, error } = await db.from("google_accounts").upsert({ user_id: userId, label: "Основной", is_legacy: true, sort: 0 }, { onConflict: "user_id,label", ignoreDuplicates: true }).select("id,label,expected_email,is_legacy,sort");
  if (error) throw new Error("Не удалось создать аккаунт Google.");
  const created = acc?.[0];
  if (created && legacy.length) {
    const st = must(await db.from("connector_status").select("connector_id,status,connected_at,last_sync_at").eq("user_id", userId), "Не удалось загрузить статус.");
    await db.from("google_account_links").upsert(legacy.filter((l) => l.connector_id in CONNECTORS).map((l) => {
      const s = st.find((x) => x.connector_id === l.connector_id);
      return {
        user_id: userId, account_id: created.id, connector_id: l.connector_id,
        // Legacy connections were authorized with the login's own ID as gateway identity.
        gateway_app_user_id: userId, connection_key_ciphertext: l.connection_key_ciphertext,
        scopes: [...CONNECTORS[l.connector_id as ConnectorId].scopes],
        status: s?.status === "connected" ? "connected" : s?.status ?? "connected", connected_at: s?.connected_at ?? null, last_sync_at: s?.last_sync_at ?? null,
      };
    }), { onConflict: "account_id,connector_id", ignoreDuplicates: true });
  }
  return must(await db.from("google_accounts").select("id,label,expected_email,is_legacy,sort").eq("user_id", userId).order("sort"), "Не удалось загрузить аккаунты Google.");
}

async function ownAccount(userId: string, accountId: string) {
  const accounts = await ensureAccounts(userId);
  const a = accounts.find((x) => x.id === accountId);
  if (!a) throw new Error("Этот аккаунт не найден в вашем кабинете.");
  return a;
}

type Link = { id: string; account_id: string; connector_id: string; gateway_app_user_id: string; connection_key_ciphertext: string | null; scopes: string[]; verified_email: string | null; status: string; error: string | null; connected_at: string | null; last_sync_at: string | null };

async function links(userId: string) {
  const db = await admin();
  return must(await db.from("google_account_links").select("id,account_id,connector_id,gateway_app_user_id,connection_key_ciphertext,scopes,verified_email,status,error,connected_at,last_sync_at").eq("user_id", userId), "Не удалось загрузить подключения.") as Link[];
}

async function setLink(userId: string, accountId: string, connector: ConnectorId, patch: Partial<Link>) {
  const db = await admin();
  const { error } = await db.from("google_account_links").update({ ...patch, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("account_id", accountId).eq("connector_id", connector);
  if (error) console.error("link status save failed", error);
}

/** UI-safe overview; never returns keys or gateway identities. */
export async function accountsOverview(userId: string) {
  const [accounts, ls] = [await ensureAccounts(userId), await links(userId)];
  return accounts.map((a) => ({
    ...a,
    links: (["google_mail", "google_calendar"] as ConnectorId[]).map((c) => {
      const l = ls.find((x) => x.account_id === a.id && x.connector_id === c);
      const has = !!l?.connection_key_ciphertext;
      return { connector: c, status: has ? l!.status : "disconnected", error: has ? l!.error : null, email: has ? l!.verified_email : null, lastSync: l?.last_sync_at ?? null, canWrite: has && c === "google_calendar" && l!.scopes.includes(CALENDAR_EVENTS) };
    }),
  }));
}

export async function addAccount(userId: string, label: string, email: string) {
  const accounts = await ensureAccounts(userId);
  if (accounts.length >= 6) throw new Error("Можно добавить не больше 6 аккаунтов.");
  if (accounts.some((a) => normEmail(a.expected_email) === normEmail(email))) throw new Error("Этот адрес уже добавлен.");
  const db = await admin();
  const { error } = await db.from("google_accounts").insert({ user_id: userId, label, expected_email: normEmail(email), sort: accounts.length });
  if (error) throw new Error(error.code === "23505" ? "Такое имя уже есть." : "Не удалось добавить аккаунт.");
}

async function call(connector: ConnectorId, key: string, path: string, required: string[], init?: RequestInit) {
  const res = await callAsAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: key, connectorId: connector, path, requiredScopes: required, init });
  if (await appUserReconnectRequired(res)) throw new ReconnectError("reconnect");
  return res;
}
async function gget(connector: ConnectorId, key: string, path: string) {
  const res = await call(connector, key, path, [...CONNECTORS[connector].scopes]);
  if (!res.ok) {
    console.error(`Google ${connector} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    throw new GoogleError(res.status, `Google ответил ошибкой ${res.status}`);
  }
  return res.json() as Promise<Record<string, unknown>>;
}

/** The Google address that actually granted access (not a hint). */
export async function grantedEmail(connector: ConnectorId, key: string) {
  if (connector === "google_mail") return String((await gget(connector, key, "/gmail/v1/users/me/profile"))["emailAddress"] ?? "");
  return String((await gget(connector, key, "/calendar/v3/calendars/primary"))["id"] ?? "");
}

export async function startAuthorization(userId: string, accountId: string, connector: ConnectorId, write: boolean, returnUrl: string) {
  const account = await ownAccount(userId, accountId);
  if (write && connector !== "google_calendar") throw new Error("Запись разрешена только для календаря.");
  const clientKey = process.env[CONNECTORS[connector].env];
  if (!clientKey) throw new Error("Подключение ещё не настроено администратором пространства");
  const scopes = write ? WRITE_SCOPES : [...CONNECTORS[connector].scopes];
  const db = await admin();
  // Each attempt gets a fresh gateway identity: a wrong-account consent can't replace a working connection.
  const attempt = must(await db.from("google_oauth_attempts").insert({ user_id: userId, account_id: account.id, connector_id: connector, scopes }).select("id,gateway_app_user_id").single(), "Не удалось начать подключение.");
  const { authorizationUrl } = await authorizeAppUserOAuth({ gatewayBaseUrl: GATEWAY_BASE_URL, connectorId: connector, appUserId: attempt.gateway_app_user_id, clientAPIKey: clientKey, returnUrl, credentialsConfiguration: { scopes } });
  return { authorizationUrl, attemptId: attempt.id };
}

export type CompleteResult = { ok: true; email: string } | { ok: false; error: string };

export async function completeAuthorization(userId: string, attemptId: string, connector: ConnectorId, code: string | null, deps = { exchange: exchangeAppUserOAuthCode, email: grantedEmail, revoke: disconnectAppUser }): Promise<CompleteResult> {
  const db = await admin();
  // Single use, owner-bound, unexpired.
  const claimed = must(await db.from("google_oauth_attempts").update({ consumed_at: new Date().toISOString() }).eq("id", attemptId).eq("user_id", userId).eq("connector_id", connector).is("consumed_at", null).gt("expires_at", new Date().toISOString()).select("account_id,gateway_app_user_id,scopes"), "Не удалось проверить подключение.");
  const attempt = claimed?.[0];
  if (!attempt) return { ok: false, error: "Эта попытка подключения устарела или не ваша. Начните заново." };
  if (!code) return { ok: false, error: "Для клиента выключен офлайн-доступ. Администратору нужно включить его." };
  const account = await ownAccount(userId, attempt.account_id);
  const { connectionAPIKey, connectorId } = await deps.exchange(GATEWAY_BASE_URL, code);
  const revokeNew = () => deps.revoke({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey, connectorId }).catch((e) => console.error("revoke failed", e instanceof Error ? e.message : e));
  if (connectorId !== connector) { await revokeNew(); return { ok: false, error: "Подключение вернуло другой сервис." }; }
  let email = "";
  try { email = normEmail(await deps.email(connector, connectionAPIKey)); } catch { await revokeNew(); return { ok: false, error: "Не удалось проверить, какой аккаунт Google разрешил доступ. Попробуйте снова." }; }
  if (!email || (account.expected_email && email !== normEmail(account.expected_email))) {
    await revokeNew();
    return { ok: false, error: `Доступ дал ${email || "другой аккаунт"}, а выбран «${account.label}» (${account.expected_email}). Ничего не сохранено — войдите в Google нужным аккаунтом.` };
  }
  const prevLink = (await links(userId)).find((l) => l.account_id === account.id && l.connector_id === connector);
  const previous = prevLink ? { key: prevLink.connection_key_ciphertext, gateway: prevLink.gateway_app_user_id } : null;
  const { error } = await db.from("google_account_links").upsert({
    user_id: userId, account_id: account.id, connector_id: connector, gateway_app_user_id: attempt.gateway_app_user_id,
    connection_key_ciphertext: encryptConnectionKey(connectionAPIKey), scopes: attempt.scopes, verified_email: email,
    status: "connected", error: null, connected_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }, { onConflict: "account_id,connector_id" });
  if (error) { await revokeNew(); return { ok: false, error: "Не удалось сохранить подключение. Попробуйте снова." }; }
  if (!account.expected_email) await db.from("google_accounts").update({ expected_email: email }).eq("id", account.id).eq("user_id", userId);
  if (previous?.key && previous.gateway !== attempt.gateway_app_user_id) {
    await deps.revoke({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: decryptConnectionKey(previous.key), connectorId: connector }).catch(() => {});
  }
  return { ok: true, email };
}

export async function disconnectAccount(userId: string, accountId: string, connector: ConnectorId) {
  await ownAccount(userId, accountId);
  const db = await admin();
  const l = (await links(userId)).find((x) => x.account_id === accountId && x.connector_id === connector);
  if (l?.connection_key_ciphertext) await disconnectAppUser({ gatewayBaseUrl: GATEWAY_BASE_URL, connectionAPIKey: decryptConnectionKey(l.connection_key_ciphertext), connectorId: connector });
  await db.from("google_account_links").update({ connection_key_ciphertext: null, status: "disconnected", error: null, scopes: [] }).eq("user_id", userId).eq("account_id", accountId).eq("connector_id", connector);
  if (connector === "google_mail") await db.from("account_messages").delete().eq("user_id", userId).eq("account_id", accountId);
  else {
    await db.from("account_events").delete().eq("user_id", userId).eq("account_id", accountId);
    await db.from("account_calendars").delete().eq("user_id", userId).eq("account_id", accountId);
    await db.from("account_ranges").delete().eq("user_id", userId).eq("account_id", accountId);
  }
}

async function connected(userId: string, connector: ConnectorId) {
  const [accounts, ls] = [await ensureAccounts(userId), await links(userId)];
  return accounts.flatMap((a) => {
    const l = ls.find((x) => x.account_id === a.id && x.connector_id === connector && x.connection_key_ciphertext);
    return l ? [{ account: a, link: l, key: decryptConnectionKey(l.connection_key_ciphertext!) }] : [];
  });
}

async function recordFailure(userId: string, accountId: string, connector: ConnectorId, e: unknown) {
  await setLink(userId, accountId, connector, e instanceof ReconnectError ? { status: "reconnect", error: "Нужно заново разрешить доступ" } : { status: "error", error: e instanceof Error ? e.message.slice(0, 200) : "Ошибка синхронизации" });
}

type GEvent = { id: string; status?: string; summary?: string; location?: string; htmlLink?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string } };
export type SyncReport = { ok: string[]; failed: { label: string; error: string }[]; skipped: boolean };

async function syncCalendarAccount(userId: string, accountId: string, key: string, range?: { from: string; to: string }) {
  const db = await admin();
  const list = await gget("google_calendar", key, "/calendar/v3/users/me/calendarList?minAccessRole=reader");
  const items = (list["items"] as Array<{ id: string; summary?: string; primary?: boolean; accessRole?: string }>) ?? [];
  const prev = must(await db.from("account_calendars").select("calendar_id,selected").eq("account_id", accountId).eq("user_id", userId), "Не удалось загрузить календари.");
  const anyPrev = prev.some((p) => p.selected);
  const cals = items.map((c) => ({ user_id: userId, account_id: accountId, calendar_id: c.id, summary: c.summary ?? c.id, is_primary: !!c.primary, access_role: c.accessRole ?? "reader", selected: anyPrev ? !!prev.find((p) => p.calendar_id === c.id)?.selected : !!c.primary }));
  await db.from("account_calendars").delete().eq("account_id", accountId).eq("user_id", userId).not("calendar_id", "in", `(${cals.map((c) => `"${c.calendar_id.replace(/"/g, "")}"`).join(",") || '""'})`);
  if (cals.length) must(await db.from("account_calendars").upsert(cals, { onConflict: "account_id,calendar_id" }), "Не удалось сохранить календари.");
  const selected = cals.filter((c) => c.selected).map((c) => c.calendar_id);
  const today = todayKey();
  const from = range?.from ?? addDays(today, -1);
  const to = range?.to ?? addDays(today, 14);
  const timeMin = new Date(`${addDays(from, -1)}T00:00:00Z`).toISOString();
  const timeMax = new Date(`${addDays(to, 2)}T00:00:00Z`).toISOString();
  await db.from("account_events").delete().eq("account_id", accountId).eq("user_id", userId).not("calendar_id", "in", `(${selected.map((x) => `"${x.replace(/"/g, "")}"`).join(",") || '""'})`);
  let count = 0;
  for (const cal of selected) {
    const rows = [];
    let pageToken = "";
    for (let p = 0; p < EVENT_PAGES; p++) {
      const q = new URLSearchParams({ singleEvents: "true", orderBy: "startTime", showDeleted: "false", timeZone: TZ, timeMin, timeMax, maxResults: "250" });
      if (pageToken) q.set("pageToken", pageToken);
      const page = await gget("google_calendar", key, `/calendar/v3/calendars/${encodeURIComponent(cal)}/events?${q}`);
      for (const e of (page["items"] as GEvent[]) ?? []) {
        if (e.status === "cancelled") continue;
        const allDay = !!e.start?.date;
        const startAt = e.start?.dateTime ?? null;
        if (!allDay && !startAt) continue;
        rows.push({
          user_id: userId, account_id: accountId, calendar_id: cal, event_id: e.id, summary: e.summary ?? "(без названия)", location: e.location ?? null,
          all_day: allDay, start_at: startAt, end_at: e.end?.dateTime ?? null, start_date: e.start?.date ?? null,
          end_date: e.end?.date ? addDays(e.end.date, -1) : null, // Google's all-day end is exclusive
          day_key: allDay ? e.start!.date! : todayKey(new Date(startAt!)), html_link: e.htmlLink ?? null, updated_at: new Date().toISOString(),
        });
      }
      pageToken = (page["nextPageToken"] as string) ?? "";
      if (!pageToken) break;
    }
    const inRange = rows.filter((r) => r.day_key >= from && r.day_key <= to);
    must(await db.from("account_events").delete().eq("account_id", accountId).eq("user_id", userId).eq("calendar_id", cal).gte("day_key", from).lte("day_key", to), "Не удалось обновить события.");
    if (inRange.length) must(await db.from("account_events").upsert(inRange, { onConflict: "account_id,calendar_id,event_id" }), "Не удалось сохранить события.");
    count += inRange.length;
  }
  must(await db.from("account_ranges").insert({ user_id: userId, account_id: accountId, from_day: from, to_day: to }), "Не удалось отметить период.");
  return count;
}

export async function syncCalendar(userId: string, range?: { from: string; to: string }): Promise<SyncReport> {
  const list = await connected(userId, "google_calendar");
  const out: SyncReport = { ok: [], failed: [], skipped: !list.length };
  for (const { account, key } of list) {
    try { await syncCalendarAccount(userId, account.id, key, range); await setLink(userId, account.id, "google_calendar", { status: "connected", error: null, last_sync_at: new Date().toISOString() }); out.ok.push(account.label); }
    catch (e) { await recordFailure(userId, account.id, "google_calendar", e); out.failed.push({ label: account.label, error: e instanceof ReconnectError ? "нужно подключить заново" : "не обновилось" }); }
  }
  return out;
}

function header(h: Array<{ name: string; value: string }> | undefined, n: string) {
  return h?.find((x) => x.name.toLowerCase() === n)?.value ?? "";
}

export async function syncMail(userId: string): Promise<SyncReport> {
  const db = await admin();
  const list = await connected(userId, "google_mail");
  const out: SyncReport = { ok: [], failed: [], skipped: !list.length };
  for (const { account, key, link } of list) {
    try {
      const page = await gget("google_mail", key, `/gmail/v1/users/me/messages?maxResults=${MAX_MESSAGES}&q=${encodeURIComponent("in:inbox newer_than:7d")}`);
      const ids = ((page["messages"] as Array<{ id: string }>) ?? []).map((m) => m.id);
      const rows = [];
      for (const id of ids) {
        const m = await gget("google_mail", key, `/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`);
        const h = (m["payload"] as { headers?: Array<{ name: string; value: string }> })?.headers;
        rows.push({
          user_id: userId, account_id: account.id, message_id: id, thread_id: (m["threadId"] as string) ?? null,
          subject: header(h, "subject").slice(0, 300) || "(без темы)", sender: header(h, "from").slice(0, 200),
          received_at: m["internalDate"] ? new Date(Number(m["internalDate"])).toISOString() : null,
          snippet: String(m["snippet"] ?? "").slice(0, 300), unread: ((m["labelIds"] as string[]) ?? []).includes("UNREAD"),
          link: `https://mail.google.com/mail/?authuser=${encodeURIComponent(link.verified_email ?? "")}#inbox/${id}`, updated_at: new Date().toISOString(),
        });
      }
      must(await db.from("account_messages").delete().eq("user_id", userId).eq("account_id", account.id), "Не удалось обновить письма.");
      if (rows.length) must(await db.from("account_messages").upsert(rows, { onConflict: "account_id,message_id" }), "Не удалось сохранить письма.");
      await setLink(userId, account.id, "google_mail", { status: "connected", error: null, last_sync_at: new Date().toISOString() });
      out.ok.push(account.label);
    } catch (e) { await recordFailure(userId, account.id, "google_mail", e); out.failed.push({ label: account.label, error: e instanceof ReconnectError ? "нужно подключить заново" : "не обновилось" }); }
  }
  return out;
}

/** Body of one already-synced message, as plain text. Never modifies the message. */
export async function messageBody(userId: string, accountId: string, messageId: string) {
  const db = await admin();
  const row = must(await db.from("account_messages").select("message_id").eq("user_id", userId).eq("account_id", accountId).eq("message_id", messageId).maybeSingle(), "Не удалось найти письмо.");
  if (!row) throw new Error("Письмо не найдено в этом аккаунте.");
  const c = (await connected(userId, "google_mail")).find((x) => x.account.id === accountId);
  if (!c) throw new Error("Gmail этого аккаунта не подключён.");
  try {
    const m = await gget("google_mail", c.key, `/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`);
    return { text: messageText(m["payload"] as Parameters<typeof messageText>[0]) };
  } catch (e) { await recordFailure(userId, accountId, "google_mail", e); throw new Error(e instanceof ReconnectError ? "Нужно заново подключить Gmail этого аккаунта." : "Не удалось загрузить текст письма."); }
}

export type NewGoogleEvent = { idempotencyKey: string; accountId: string; calendarId: string; title: string; date: string; start: string; end: string; timeZone: string; location?: string };

/** Deterministic Google event id (base32hex subset) so a retried save can't create a second event. */
export function googleEventId(key: string) { return `mb${key.replace(/-/g, "").toLowerCase()}`; }

export async function createGoogleEvent(userId: string, ev: NewGoogleEvent) {
  const db = await admin();
  const account = await ownAccount(userId, ev.accountId);
  const c = (await connected(userId, "google_calendar")).find((x) => x.account.id === account.id);
  if (!c) return { ok: false as const, error: `Google Календарь аккаунта «${account.label}» не подключён.` };
  if (!c.link.scopes.includes(CALENDAR_EVENTS)) return { ok: false as const, error: `Для «${account.label}» ещё не разрешено создавать события. Дайте отдельное разрешение в настройках.`, needsWrite: true };
  const cal = must(await db.from("account_calendars").select("calendar_id,access_role,summary").eq("user_id", userId).eq("account_id", account.id).eq("calendar_id", ev.calendarId).maybeSingle(), "Не удалось проверить календарь.");
  if (!cal || !["owner", "writer"].includes(cal.access_role)) return { ok: false as const, error: "В этот календарь нельзя записывать." };
  const gid = googleEventId(ev.idempotencyKey);
  const existing = must(await db.from("google_event_writes").select("status,account_id,calendar_id,html_link").eq("user_id", userId).eq("idempotency_key", ev.idempotencyKey).maybeSingle(), "Не удалось проверить сохранение.");
  if (existing && (existing.account_id !== account.id || existing.calendar_id !== ev.calendarId)) return { ok: false as const, error: "Этот черновик уже сохраняли в другой календарь. Создайте новый." };
  if (existing?.status === "saved") return { ok: true as const, link: existing.html_link, duplicate: true };
  if (!existing) must(await db.from("google_event_writes").insert({ user_id: userId, idempotency_key: ev.idempotencyKey, account_id: account.id, calendar_id: ev.calendarId, google_event_id: gid }), "Не удалось начать сохранение.");
  const body = { id: gid, summary: ev.title, location: ev.location || undefined, start: { dateTime: `${ev.date}T${ev.start}:00`, timeZone: ev.timeZone }, end: { dateTime: `${ev.date}T${ev.end}:00`, timeZone: ev.timeZone } };
  const path = `/calendar/v3/calendars/${encodeURIComponent(ev.calendarId)}/events`;
  const fail = async (error: string) => { await db.from("google_event_writes").update({ status: "failed", error, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("idempotency_key", ev.idempotencyKey); return { ok: false as const, error }; };
  try {
    // No attendees: nothing is sent to other people. sendUpdates=none for safety.
    let res = await call("google_calendar", c.key, `${path}?sendUpdates=none`, [CALENDAR_READ, CALENDAR_EVENTS], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.status === 409) res = await call("google_calendar", c.key, `${path}/${gid}`, [CALENDAR_READ, CALENDAR_EVENTS]); // already created by an earlier try
    if (!res.ok) {
      console.error(`Google event insert ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return fail(res.status === 403 ? "Google не разрешил запись в этот календарь." : res.status === 400 ? "Google отклонил данные события. Проверьте дату и время." : `Google ответил ошибкой ${res.status}. Событие не сохранено — можно повторить.`);
    }
    const saved = await res.json() as { htmlLink?: string; status?: string };
    if (saved.status === "cancelled") return fail("Событие с этим черновиком было удалено в Google. Создайте новый черновик.");
    await db.from("google_event_writes").update({ status: "saved", error: null, html_link: saved.htmlLink ?? null, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("idempotency_key", ev.idempotencyKey);
    return { ok: true as const, link: saved.htmlLink ?? null, duplicate: false };
  } catch (e) {
    if (e instanceof ReconnectError) { await recordFailure(userId, account.id, "google_calendar", e); return fail("Разрешение на запись нужно выдать заново."); }
    return fail("Нет связи с Google. Событие не сохранено — можно повторить.");
  }
}

function hm(iso: string | null) {
  return iso ? new Intl.DateTimeFormat("ru-RU", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "";
}

/** Rule-based combined brief: each line names its account; failures are listed per account. Null when nothing is connected. */
export async function buildBrief(userId: string) {
  const db = await admin();
  const day = todayKey();
  const [accounts, ls] = [await ensureAccounts(userId), await links(userId)];
  const [{ data: ev, error: e1 }, { data: msgs, error: e2 }, { data: tasks, error: e3 }] = await Promise.all([
    db.from("account_events").select("account_id,summary,location,all_day,start_at,end_at").eq("user_id", userId).eq("day_key", day).order("start_at"),
    db.from("account_messages").select("account_id,subject,unread").eq("user_id", userId).order("received_at", { ascending: false }).limit(100),
    db.from("user_items").select("data").eq("user_id", userId).eq("coll", "tasks").eq("data->>done", "false").limit(30),
  ]);
  if (e1 || e2 || e3) throw new Error("Не удалось загрузить данные аккаунта для сводки.");
  const live = ls.filter((l) => l.connection_key_ciphertext);
  if (!live.length) return null;
  const lines: string[] = [];
  for (const a of accounts) {
    const cal = live.find((l) => l.account_id === a.id && l.connector_id === "google_calendar");
    const mail = live.find((l) => l.account_id === a.id && l.connector_id === "google_mail");
    if (!cal && !mail) continue;
    lines.push(`— ${a.label}${(cal ?? mail)?.verified_email ? ` (${(cal ?? mail)!.verified_email})` : ""}`);
    if (cal) {
      if (cal.status !== "connected") lines.push(`⚠ Календарь не обновился: ${cal.status === "reconnect" ? "нужно подключить заново" : "ошибка"}.`);
      const evs = (ev ?? []).filter((e) => e.account_id === a.id);
      lines.push(evs.length ? `События сегодня (${evs.length}):` : "Событий сегодня нет.");
      for (const e of evs) lines.push(`• ${e.all_day ? "весь день" : `${hm(e.start_at)}–${hm(e.end_at)}`} — ${e.summary}${e.location ? ` (${e.location})` : ""}`);
    } else lines.push("Календарь не подключён.");
    if (mail) {
      if (mail.status !== "connected") lines.push(`⚠ Почта не обновилась: ${mail.status === "reconnect" ? "нужно подключить заново" : "ошибка"}.`);
      const unread = (msgs ?? []).filter((m) => m.account_id === a.id && m.unread);
      lines.push(unread.length ? `Непрочитанных писем за 7 дней: ${unread.length}. Последние: ${unread.slice(0, 3).map((m) => `«${m.subject}»`).join(", ")}.` : "Непрочитанных писем нет.");
    } else lines.push("Gmail не подключён.");
  }
  const open = (tasks ?? []).flatMap((row) => {
    const t = row.data;
    return t && typeof t === "object" && !Array.isArray(t) && typeof t["title"] === "string" && t["done"] === false ? [t["title"]] : [];
  });
  lines.push(open.length ? `Открытых задач: ${open.length}. ${open.slice(0, 5).join("; ")}.` : "Открытых задач нет.");
  const text = lines.join("\n");
  const { error } = await db.from("daily_briefs").upsert({ user_id: userId, brief_date: day, content: text, generated_at: new Date().toISOString() }, { onConflict: "user_id,brief_date" });
  if (error) throw new Error("Не удалось сохранить сводку в аккаунте.");
  return text;
}

export async function hasAnyConnection(userId: string) {
  const db = await admin();
  const { count } = await db.from("google_account_links").select("id", { count: "exact", head: true }).eq("user_id", userId).not("connection_key_ciphertext", "is", null);
  if (count) return true;
  const { count: legacy } = await db.from("app_user_connections").select("id", { count: "exact", head: true }).eq("user_id", userId);
  return !!legacy;
}

export function madridNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  return { day: todayKey(), hour: Number(parts.find((p) => p.type === "hour")?.value ?? 0) };
}
