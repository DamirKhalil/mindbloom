import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CONNECTORS, googleOAuthError } from "./google-config";

const connector = z.enum(["google_mail", "google_calendar"]);
const id = z.string().uuid();
const dayRe = /^\d{4}-\d{2}-\d{2}$/;
const dayNum = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 86400000;
type St = { connector_id: string; status: string; error: string | null; last_sync_at: string | null };

/** Per-connector summary across family accounts (connected if any account is). */
function summarize(accounts: Awaited<ReturnType<typeof import("./google.server").accountsOverview>>): St[] {
  return (["google_mail", "google_calendar"] as const).flatMap((c) => {
    const ls = accounts.map((a) => ({ a, l: a.links.find((x) => x.connector === c)! })).filter((x) => x.l.status !== "disconnected");
    if (!ls.length) return [];
    const bad = ls.filter((x) => x.l.status !== "connected");
    const good = ls.filter((x) => x.l.status === "connected");
    return [{ connector_id: c, status: good.length ? "connected" : bad[0]!.l.status, error: bad.length ? bad.map((x) => `${x.a.label}: ${x.l.error ?? "ошибка"}`).join("; ") : null, last_sync_at: good.map((x) => x.l.lastSync).filter(Boolean).sort().at(-1) ?? null }];
  });
}

/** Overview for Settings. clientReady=false means the workspace OAuth client is not linked yet. */
export const getConnections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { accountsOverview } = await import("./google.server");
    const accounts = await accountsOverview(context.userId);
    const [{ data: cals, error: ce }, { data: settings, error: se }] = await Promise.all([
      context.supabase.from("account_calendars").select("account_id,calendar_id,summary,is_primary,access_role,selected").order("is_primary", { ascending: false }),
      context.supabase.from("user_settings").select("daily_enabled,daily_time").maybeSingle(),
    ]);
    if (ce || se) throw new Error("Не удалось проверить подключения аккаунта. Попробуйте снова.");
    return {
      clientReady: { google_mail: !!process.env[CONNECTORS.google_mail.env], google_calendar: !!process.env[CONNECTORS.google_calendar.env] },
      accounts, status: summarize(accounts), calendars: cals ?? [],
      settings: settings ?? { daily_enabled: false, daily_time: "07:00" },
    };
  });

export const addGoogleAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ label: z.string().trim().min(1).max(40), email: z.string().trim().email().max(320) }).parse(d))
  .handler(async ({ data, context }) => {
    const { addAccount } = await import("./google.server");
    try { await addAccount(context.userId, data.label, data.email); return { ok: true as const }; }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Не удалось добавить" }; }
  });

export const startConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ connector, accountId: id, write: z.boolean().default(false) }).parse(d))
  .handler(async ({ data, context }) => {
    const request = getRequest();
    const url = new URL(request.url);
    const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL("/api/public/oauth/google/return", sandboxHost ? `https://${sandboxHost}` : url.origin).toString();
    const { startAuthorization } = await import("./google.server");
    try { return await startAuthorization(context.userId, data.accountId, data.connector, data.write, returnUrl); }
    catch (error) { throw new Error(error instanceof Error && /аккаунт|настроено|Запись/.test(error.message) ? error.message : googleOAuthError(error)); }
  });

export const completeConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().min(1).max(2000).nullable(), connector, attemptId: id }).parse(d))
  .handler(async ({ data, context }) => {
    const { completeAuthorization } = await import("./google.server");
    try { return await completeAuthorization(context.userId, data.attemptId, data.connector, data.code); }
    catch (error) { return { ok: false as const, error: googleOAuthError(error) }; }
  });

export const disconnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ connector, accountId: id }).parse(d))
  .handler(async ({ data, context }) => {
    const { disconnectAccount } = await import("./google.server");
    await disconnectAccount(context.userId, data.accountId, data.connector);
    return { ok: true };
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ daily_enabled: z.boolean(), daily_time: z.string().regex(/^([01]\d|2[0-3]):00$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("user_settings").upsert({ user_id: context.userId, ...data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Which calendars of one account are shown. At least one stays selected. */
export const saveCalendarSelection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ accountId: id, calendarIds: z.array(z.string().min(1).max(300)).min(1).max(50) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: e1 } = await supabaseAdmin.from("account_calendars").update({ selected: false }).eq("user_id", context.userId).eq("account_id", data.accountId).not("calendar_id", "in", `(${data.calendarIds.map((c) => `"${c.replace(/"/g, "")}"`).join(",")})`);
    const { data: on, error: e2 } = await supabaseAdmin.from("account_calendars").update({ selected: true }).eq("user_id", context.userId).eq("account_id", data.accountId).in("calendar_id", data.calendarIds).select("calendar_id");
    if (e1 || e2 || !on?.length) throw new Error("Не удалось сохранить выбор календарей.");
    return { ok: true };
  });

const reportText = (r: { failed: { label: string; error: string }[] }) => r.failed.length ? r.failed.map((f) => `${f.label}: ${f.error}`).join("; ") : undefined;

export const syncNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { syncCalendar, syncMail } = await import("./google.server");
    const out: { calendar?: string; mail?: string } = {};
    try { out.calendar = reportText(await syncCalendar(context.userId)); } catch (e) { out.calendar = e instanceof Error ? e.message : "ошибка"; }
    try { out.mail = reportText(await syncMail(context.userId)); } catch (e) { out.mail = e instanceof Error ? e.message : "ошибка"; }
    return out;
  });

export const prepareDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { syncCalendar, syncMail, buildBrief } = await import("./google.server");
    const failed: string[] = [];
    try { const r = await syncCalendar(context.userId); failed.push(...r.failed.map((f) => `календарь ${f.label}`)); } catch { failed.push("календарь"); }
    try { const r = await syncMail(context.userId); failed.push(...r.failed.map((f) => `почта ${f.label}`)); } catch { failed.push("почта"); }
    try {
      const brief = await buildBrief(context.userId);
      return { brief, error: failed.length ? `Сводка собрана, но не обновилось: ${failed.join(", ")}. Проверьте подключения.` : brief ? null : "Нет подключённых источников для сводки." };
    } catch (e) {
      console.error("brief failed", e);
      return { brief: null, error: "Не удалось подготовить сводку. Попробуйте позже." };
    }
  });

export const getSynced = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ day: z.string().regex(dayRe) }).parse(d))
  .handler(async ({ data, context }) => {
    const { accountsOverview } = await import("./google.server");
    const accounts = await accountsOverview(context.userId);
    const [{ data: events, error: e1 }, { data: messages, error: e2 }, { data: brief, error: e3 }] = await Promise.all([
      context.supabase.from("account_events").select("account_id,event_id,calendar_id,summary,location,all_day,start_at,end_at,html_link").eq("day_key", data.day).order("start_at"),
      context.supabase.from("account_messages").select("account_id,message_id,subject,sender,received_at,unread,snippet,link").order("received_at", { ascending: false }).limit(60),
      context.supabase.from("daily_briefs").select("content,generated_at").eq("brief_date", data.day).maybeSingle(),
    ]);
    if (e1 || e2 || e3) throw new Error("Не удалось загрузить данные Google из аккаунта. Попробуйте снова.");
    const label = (a: string) => accounts.find((x) => x.id === a)?.label ?? "";
    return {
      accounts: accounts.map((a) => ({ id: a.id, label: a.label, links: a.links })),
      events: (events ?? []).map((e) => ({ ...e, account: label(e.account_id) })),
      messages: (messages ?? []).map((m) => ({ ...m, account: label(m.account_id) })),
      brief, status: summarize(accounts),
    };
  });

/** Plain-text body of one synced message, fetched on demand. */
export const getMessageBody = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ accountId: id, messageId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { messageBody } = await import("./google.server");
    try { return { ok: true as const, ...(await messageBody(context.userId, data.accountId, data.messageId)) }; }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Не удалось загрузить письмо." }; }
  });

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const googleEventSchema = z.object({
  idempotencyKey: id, accountId: id, calendarId: z.string().min(1).max(300),
  title: z.string().trim().min(1).max(300), date: z.string().regex(dayRe), start: hm, end: hm,
  timeZone: z.literal("Europe/Madrid"), location: z.string().trim().max(300).optional(),
}).refine((e) => e.end > e.start, "Окончание должно быть позже начала");

/** The one Google write: an explicitly reviewed event, retry-safe. */
export const saveGoogleEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => googleEventSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { createGoogleEvent } = await import("./google.server");
    try { return await createGoogleEvent(context.userId, data); }
    catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Событие не сохранено." }; }
  });

const importSchema = z.object({
  notes: z.array(z.object({ id: z.string().max(100), title: z.string().max(500), body: z.string().max(20000), pinned: z.boolean() })).max(1000),
  tasks: z.array(z.object({ id: z.string().max(100), title: z.string().max(500), done: z.boolean(), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })).max(1000),
});

/** Copies local notes/tasks into the signed-in account. Dedupe key = (user_id, local_id); existing rows are left as they are. */
export const importLocal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => importSchema.parse(d))
  .handler(async ({ data, context }) => {
    const n = data.notes.map((x) => ({ user_id: context.userId, local_id: x.id, title: x.title, body: x.body, pinned: x.pinned }));
    const t = data.tasks.map((x) => ({ user_id: context.userId, local_id: x.id, title: x.title, done: x.done, due: x.due ?? null }));
    const r1 = n.length ? await context.supabase.from("cloud_notes").upsert(n, { onConflict: "user_id,local_id", ignoreDuplicates: true }).select("id") : { data: [], error: null };
    if (r1.error) throw new Error(r1.error.message);
    const r2 = t.length ? await context.supabase.from("cloud_tasks").upsert(t, { onConflict: "user_id,local_id", ignoreDuplicates: true }).select("id") : { data: [], error: null };
    if (r2.error) throw new Error(r2.error.message);
    const [{ count: notes }, { count: tasks }] = await Promise.all([
      context.supabase.from("cloud_notes").select("id", { count: "exact", head: true }),
      context.supabase.from("cloud_tasks").select("id", { count: "exact", head: true }),
    ]);
    return { addedNotes: r1.data?.length ?? 0, addedTasks: r2.data?.length ?? 0, notes: notes ?? 0, tasks: tasks ?? 0 };
  });

/** Synced Google events for a day range (inclusive), labelled by account. */
export const getSyncedEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ from: z.string().regex(dayRe), to: z.string().regex(dayRe) }).parse(d))
  .handler(async ({ data, context }) => {
    const [{ data: rows, error }, { data: accs }, { data: cov, error: coverageError }] = await Promise.all([
      context.supabase.from("account_events").select("account_id,event_id,calendar_id,summary,location,all_day,start_at,end_at,day_key").gte("day_key", data.from).lte("day_key", data.to).order("start_at").limit(800),
      context.supabase.from("google_accounts").select("id,label"),
      context.supabase.from("account_ranges").select("account_id").lte("from_day", data.from).gte("to_day", data.to),
    ]);
    if (error) return { events: [], covered: false, error: "Не удалось загрузить события Google" };
    const events = (rows ?? []).map((e) => ({ ...e, account: accs?.find((a) => a.id === e.account_id)?.label ?? "" }));
    if (coverageError) return { events, covered: false, error: "Не удалось проверить загруженный период Google" };
    const { accountsOverview } = await import("./google.server");
    const need = (await accountsOverview(context.userId)).filter((a) => a.links.some((l) => l.connector === "google_calendar" && l.status === "connected")).map((a) => a.id);
    return { events, covered: need.every((a) => cov?.some((c) => c.account_id === a)), error: null as string | null };
  });

/** Loads Google events for a range on demand (e.g. a viewed month). Max 62 days, within a year of today. */
export const syncRange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ from: z.string().regex(dayRe), to: z.string().regex(dayRe) })
      .refine((r) => r.from <= r.to, "from after to")
      .refine((r) => dayNum(r.to) - dayNum(r.from) <= 62, "range too long")
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { todayKey } = await import("@/lib/dates");
    const t = dayNum(todayKey());
    if (dayNum(data.from) < t - 366 || dayNum(data.to) > t + 366) return { ok: false, error: "Можно загрузить события только в пределах года от сегодня" };
    const { syncCalendar } = await import("@/lib/google.server");
    try {
      const r = await syncCalendar(context.userId, data);
      if (r.skipped) return { ok: false, error: "Google Календарь не подключён" };
      return { ok: !r.failed.length, error: r.failed.length ? `Не загрузилось: ${reportText(r)}` : null as string | null };
    } catch (e) {
      console.error("syncRange failed", e instanceof Error ? e.message : e);
      return { ok: false, error: "Не удалось загрузить события Google за этот период" };
    }
  });

/** Saves the children's schedule to the account (owner-only row). */
export const saveCloudKids = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(async (d) => (await import("@/lib/kids")).kidsSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("cloud_kids").upsert({ user_id: context.userId, data, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Account copies for pulling onto this device. */
export const pullCloud = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: notes }, { data: tasks }, { data: kids }] = await Promise.all([
      context.supabase.from("cloud_notes").select("local_id,title,body,pinned").limit(1000),
      context.supabase.from("cloud_tasks").select("local_id,title,done,due").limit(1000),
      context.supabase.from("cloud_kids").select("data").maybeSingle(),
    ]);
    return { notes: notes ?? [], tasks: tasks ?? [], kidsJson: kids?.data ? JSON.stringify(kids.data) : null };
  });

/** Event drafts handed in by ChatGPT (MCP) or dictation; they only become Google events after review in the app. */
export const getEventDrafts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("user_items").select("item_id,data,updated_at").eq("user_id", context.userId).eq("coll", "event_drafts").order("updated_at", { ascending: false }).limit(20);
    if (error) throw new Error("Не удалось загрузить черновики.");
    return (data ?? []).flatMap((r) => {
      const d = r.data as Record<string, unknown> | null;
      return d && typeof d["text"] === "string" ? [{ id: r.item_id, text: d["text"] as string, accountHint: typeof d["account"] === "string" ? d["account"] as string : null }] : [];
    });
  });

export const deleteEventDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("user_items").delete().eq("user_id", context.userId).eq("coll", "event_drafts").eq("item_id", data.id);
    if (error) throw new Error("Не удалось удалить черновик.");
    return { ok: true };
  });
