// Account store: the signed-in user's records live in Lovable Cloud (user_items/user_docs, owner-only RLS).
// This module keeps an in-memory copy for instant UI and writes every change through to the account.
import { useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { addDays, todayKey } from "./dates";
import { clearDemoFlag, isDemoFlagSet, setDemoFlag } from "./demo-flag";
import { EMPTY_KIDS, kidsSchema, type Kids } from "./kids";
import { fixedProfile } from "./profile";

export type Note = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
  demo?: boolean;
};
export type Task = {
  id: string;
  title: string;
  done: boolean;
  due?: string;
  /** Optional clock range for the today board (HH:MM). */
  start?: string;
  end?: string;
  place?: string;
  remind?: boolean;
  createdAt: number;
  demo?: boolean;
};
export type CalEvent = {
  id: string;
  title: string;
  date: string;
  start?: string;
  end?: string;
  place?: string;
  note?: string;
  demo?: boolean;
};
export type Trip = {
  id: string;
  title: string;
  start: string;
  end: string;
  route: string;
  note: string;
  demo?: boolean;
};
export type Holiday = { id: string; title: string; start: string; end: string; demo?: boolean };
export type Settings = { name: string; demo: boolean; city: string };

export type Data = {
  notes: Note[];
  tasks: Task[];
  events: CalEvent[];
  trips: Trip[];
  holidays: Holiday[];
  settings: Settings;
  kids: Kids;
};
export type Coll = "notes" | "tasks" | "events" | "trips" | "holidays";

export const STORAGE_KEY = "mindbloom:v1";

const DEFAULTS: Data = {
  notes: [],
  tasks: [],
  events: [],
  trips: [],
  holidays: [],
  settings: { name: "Елена", demo: false, city: "Барселона" },
  kids: EMPTY_KIDS,
};

type Status = "idle" | "loading" | "ready" | "error";
export type SaveState = "saved" | "saving" | "failed";
type Pending = { count: number } | null;
type State = {
  data: Data;
  status: Status;
  userId: string | null;
  error: string | null;
  notice: string | null;
  save: SaveState;
  saveError: string | null;
  pendingImport: Pending;
};
const INITIAL: State = {
  data: DEFAULTS,
  status: "idle",
  userId: null,
  error: null,
  notice: null,
  save: "saved",
  saveError: null,
  pendingImport: null,
};
let state: State = INITIAL;
/** Last data the server acknowledged; saves send diff(acked, state.data), so they coalesce and the latest edit wins. */
let acked: Data = DEFAULTS;
/** Bumped on every sign-in/sign-out; async work from an older generation is ignored. */
let gen = 0;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const COLLS: Coll[] = ["notes", "tasks", "events", "trips", "holidays"];
const emit = () => listeners.forEach((l) => l());
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  emit();
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const getData = () => state.data;
const getServerData = () => DEFAULTS;

// ---- Safe browser storage (may be denied, full or contain garbage) ----
export function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function safeSet(key: string, v: string): boolean {
  try {
    window.localStorage.setItem(key, v);
    return true;
  } catch {
    return false;
  }
}

/** Legacy browser blob (pre-account versions). Read-only: kept as the original, never rewritten. */
export const OWNER_KEY = "mindbloom:v1:owner";
/** Per-account marker: import finished or declined for this account in this browser origin. Never rerun after it is set. */
export const importDoneKey = (userId: string) => `mindbloom:v1:import-done:${userId}`;

// ---- Backend (swappable in tests) ----
export type ItemRow = { coll: string; item_id: string; data: unknown };
export type Backend = {
  load(userId: string): Promise<{ items: ItemRow[]; docs: { key: string; data: unknown }[] }>;
  write(userId: string, ops: Ops): Promise<void>;
  insertIfMissing(userId: string, rows: ReturnType<typeof legacyRows>): Promise<void>;
  wipe(userId: string): Promise<void>;
};
export type Ops = {
  ups: { coll: Coll; item_id: string; data: unknown }[];
  dels: { coll: Coll; ids: string[] }[];
  docs: { key: "settings" | "kids"; data: unknown }[];
};

const supabaseBackend: Backend = {
  async load(userId) {
    const items: ItemRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase
        .from("user_items")
        .select("coll,item_id,data")
        .eq("user_id", userId)
        .order("created_at")
        .range(from, from + 999);
      if (error) throw error;
      items.push(...data);
      if (data.length < 1000) break;
    }
    const { data: docs, error } = await supabase
      .from("user_docs")
      .select("key,data")
      .eq("user_id", userId);
    if (error) throw error;
    return { items, docs: docs ?? [] };
  },
  async write(userId, ops) {
    const now = new Date().toISOString();
    if (ops.ups.length) {
      const { error } = await supabase.from("user_items").upsert(
        ops.ups.map((u) => ({
          user_id: userId,
          coll: u.coll,
          item_id: u.item_id,
          data: u.data as Json,
          updated_at: now,
        })),
        { onConflict: "user_id,coll,item_id" },
      );
      if (error) throw error;
    }
    for (const d of ops.dels) {
      const { error } = await supabase
        .from("user_items")
        .delete()
        .eq("user_id", userId)
        .eq("coll", d.coll)
        .in("item_id", d.ids);
      if (error) throw error;
    }
    if (ops.docs.length) {
      const { error } = await supabase.from("user_docs").upsert(
        ops.docs.map((d) => ({
          user_id: userId,
          key: d.key,
          data: d.data as Json,
          updated_at: now,
        })),
        { onConflict: "user_id,key" },
      );
      if (error) throw error;
    }
  },
  async insertIfMissing(userId, { items, docs }) {
    for (let i = 0; i < items.length; i += 500) {
      const { error } = await supabase
        .from("user_items")
        .upsert(items.slice(i, i + 500), {
          onConflict: "user_id,coll,item_id",
          ignoreDuplicates: true,
        });
      if (error) throw error;
    }
    if (docs.length) {
      const { error } = await supabase
        .from("user_docs")
        .upsert(docs, { onConflict: "user_id,key", ignoreDuplicates: true });
      if (error) throw error;
    }
  },
  async wipe(userId) {
    const [a, b] = await Promise.all([
      supabase.from("user_items").delete().eq("user_id", userId),
      supabase.from("user_docs").delete().eq("user_id", userId),
    ]);
    if (a.error || b.error) throw a.error ?? b.error;
  },
};
let backend: Backend = supabaseBackend;
export function __setBackend(b: Backend) {
  backend = b;
}
export function __resetForTests() {
  gen++;
  state = INITIAL;
  acked = DEFAULTS;
  queue = Promise.resolve();
  emit();
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);

export function fromRows(items: ItemRow[], docs: { key: string; data: unknown }[]): Data {
  const d: Data = { ...DEFAULTS, notes: [], tasks: [], events: [], trips: [], holidays: [] };
  for (const r of items)
    if ((COLLS as string[]).includes(r.coll) && isObj(r.data) && typeof r.data["id"] === "string")
      (d[r.coll as Coll] as unknown[]).push(r.data);
  d.notes.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  for (const doc of docs) {
    if (doc.key === "settings" && isObj(doc.data))
      d.settings = { ...DEFAULTS.settings, ...(doc.data as Partial<Settings>) };
    if (doc.key === "kids") {
      const k = kidsSchema.safeParse(doc.data);
      if (k.success) d.kids = k.data;
    }
  }
  d.settings = fixedProfile(d.settings);
  return d;
}

/** Pure: rows to copy from a legacy browser blob. Tolerates malformed shapes; demo items are never imported. */
export function legacyRows(blob: unknown, userId: string) {
  const b = isObj(blob) ? blob : {};
  const items = COLLS.flatMap((c) =>
    (Array.isArray(b[c]) ? (b[c] as unknown[]) : [])
      .filter(
        (x): x is Record<string, unknown> =>
          isObj(x) &&
          typeof x["id"] === "string" &&
          (x["id"] as string).length > 0 &&
          (x["id"] as string).length <= 100 &&
          !x["demo"],
      )
      .map((x) => ({ user_id: userId, coll: c, item_id: x["id"] as string, data: x as Json })),
  );
  const docs: { user_id: string; key: string; data: Json }[] = [];
  if (isObj(b["settings"]))
    docs.push({
      user_id: userId,
      key: "settings",
      data: { ...DEFAULTS.settings, ...(b["settings"] as Partial<Settings>) } as Json,
    });
  const k = kidsSchema.safeParse(b["kids"]);
  if (k.success && k.data.children.length)
    docs.push({ user_id: userId, key: "kids", data: k.data as unknown as Json });
  return { items, docs };
}

function readLegacy(): unknown {
  const raw = safeGet(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** What to do with this browser's old records for this account. Ownerless data is only offered, never auto-imported. */
export function legacyDecision(
  userId: string,
): { kind: "none" } | { kind: "other-owner" } | { kind: "offer"; count: number } {
  if (safeGet(importDoneKey(userId))) return { kind: "none" };
  const blob = readLegacy();
  if (!blob) return { kind: "none" };
  const owner = safeGet(OWNER_KEY);
  if (owner && owner !== userId) return { kind: "other-owner" };
  const { items, docs } = legacyRows(blob, userId);
  if (!items.length && !docs.some((d) => d.key === "kids")) return { kind: "none" };
  return { kind: "offer", count: items.length };
}

/** Loads the signed-in user's account data. Guarded by generation so a stale load never overwrites a newer session. */
export async function startCloud(userId: string) {
  if (state.userId === userId && (state.status === "ready" || state.status === "loading")) return;
  const my = ++gen;
  queue = Promise.resolve();
  set({ ...INITIAL, status: "loading", userId });
  try {
    const r = await backend.load(userId);
    if (my !== gen) return;
    const data = fromRows(r.items, r.docs);
    acked = data;
    const dec = legacyDecision(userId);
    set({
      data,
      status: "ready",
      pendingImport: dec.kind === "offer" ? { count: dec.count } : null,
      notice:
        dec.kind === "other-owner"
          ? "В этом браузере есть старые записи другого аккаунта. В ваш аккаунт они не добавлены."
          : null,
    });
  } catch (e) {
    if (my !== gen) return;
    console.error("cloud load failed", e);
    set({
      status: "error",
      error: "Не удалось загрузить данные аккаунта. Проверьте интернет и попробуйте снова.",
    });
  }
}

/** Explicit, one-time import of this browser's old records into the signed-in account. */
export async function confirmImport(): Promise<boolean> {
  const userId = state.userId;
  const my = gen;
  if (!userId || state.status !== "ready") return false;
  const owner = safeGet(OWNER_KEY);
  if (owner && owner !== userId) return false;
  const rows = legacyRows(readLegacy(), userId);
  try {
    await backend.insertIfMissing(userId, rows);
    if (my !== gen) return false;
    safeSet(OWNER_KEY, userId);
    safeSet(importDoneKey(userId), new Date().toISOString());
    const r = await backend.load(userId);
    if (my !== gen) return false;
    const data = fromRows(r.items, r.docs);
    acked = data;
    // keep any local edits made meanwhile on top: only replace when nothing is unsaved
    set({
      data: state.save === "saved" ? data : state.data,
      pendingImport: null,
      notice: `Старые записи из этого браузера добавлены в аккаунт: ${rows.items.length}.`,
    });
    return true;
  } catch (e) {
    console.error("import failed", e);
    if (my === gen) set({ notice: "Перенос старых записей не удался — попробуйте ещё раз." });
    return false;
  }
}
export function declineImport() {
  const userId = state.userId;
  if (!userId) return;
  safeSet(importDoneKey(userId), "declined");
  set({ pendingImport: null });
}

/** Local-only preview identity — never written to Lovable Cloud. */
export const DEMO_USER_ID = "__mindbloom_demo__";

export function isDemoMode() {
  return state.userId === DEMO_USER_ID || isDemoFlagSet();
}

export function enterDemoMode() {
  setDemoFlag();
}

export function exitDemoMode() {
  clearDemoFlag();
  resetStore();
}

/** Sample kids schedule for the preview cabinet (fictional). */
function buildDemoKids(): Kids {
  return kidsSchema.parse({
    children: [
      {
        name: "Альберт",
        school: { start: "09:00", end: "16:45" },
        lessons: {
          mon: [
            { title: "Чтение" },
            { title: "Математика" },
            { title: "Ест. науки" },
            { title: "Испанский" },
            { title: "Религия" },
            { title: "Плавание" },
          ],
          tue: [{ title: "Математика" }, { title: "Испанский" }],
          wed: [{ title: "Чтение" }, { title: "Математика" }, { title: "Ест. науки" }],
          thu: [{ title: "Испанский" }, { title: "Математика" }],
          fri: [{ title: "Чтение" }, { title: "Спорт" }],
        },
        clubs: [
          { day: "mon", title: "Акроданс", start: "17:30" },
          { day: "tue", title: "Английский", start: "18:00" },
          { day: "wed", title: "Английский", start: "18:00" },
          { day: "thu", title: "ММА", start: "18:30" },
          { day: "fri", title: "ММА", start: "18:30" },
        ],
        kit: { sport: ["wed"], swim: ["mon"] },
      },
    ],
    exceptions: [],
  });
}

/** Opens the cabinet with fictional sample data only — no cloud load, no personal records. */
export function startDemo() {
  const today = todayKey();
  const sample = buildDemo(today);
  const data: Data = {
    ...sample,
    settings: { name: "Елена", demo: true, city: "Барселона" },
    kids: buildDemoKids(),
  };
  gen++;
  queue = Promise.resolve();
  acked = data;
  set({
    data,
    status: "ready",
    userId: DEMO_USER_ID,
    error: null,
    notice: "Демонстрация: вымышленные данные. Ваш личный аккаунт не открыт.",
    save: "saved",
    saveError: null,
    pendingImport: null,
  });
}

export function resetStore() {
  gen++;
  queue = Promise.resolve();
  acked = DEFAULTS;
  state = INITIAL;
  emit();
}
export function retryCloud() {
  const u = state.userId;
  if (u) {
    state = { ...state, status: "idle" };
    void startCloud(u);
  }
}

export function diff(prev: Data, next: Data): Ops {
  const ops: Ops = { ups: [], dels: [], docs: [] };
  for (const c of COLLS) {
    const a = new Map((prev[c] as Array<{ id: string }>).map((x) => [x.id, x]));
    const b = new Map((next[c] as Array<{ id: string; demo?: boolean }>).map((x) => [x.id, x]));
    for (const [id, x] of b)
      if (!x.demo && a.get(id) !== x) ops.ups.push({ coll: c, item_id: id, data: x });
    const gone = [...a.keys()].filter((id) => !b.has(id));
    if (gone.length) ops.dels.push({ coll: c, ids: gone });
  }
  if (prev.settings !== next.settings) ops.docs.push({ key: "settings", data: next.settings });
  if (prev.kids !== next.kids) ops.docs.push({ key: "kids", data: next.kids });
  return ops;
}

/** Serialized flush: sends everything not yet acknowledged. Resolves true only after the server confirmed. */
function flush(): Promise<boolean> {
  const userId = state.userId;
  const my = gen;
  const run = queue.then(async () => {
    if (my !== gen || !userId) return false;
    const target = state.data;
    const ops = diff(acked, target);
    if (!ops.ups.length && !ops.dels.length && !ops.docs.length) {
      if (state.data === target) set({ save: "saved", saveError: null });
      return true;
    }
    // Demo preview never touches the cloud account.
    if (userId === DEMO_USER_ID) {
      acked = target;
      set({ save: "saved", saveError: null });
      return true;
    }
    set({ save: "saving" });
    try {
      await backend.write(userId, ops);
      if (my !== gen) return false;
      acked = target;
      set({ save: state.data === target ? "saved" : "saving", saveError: null });
      return true;
    } catch (e) {
      if (my !== gen) return false;
      console.error("cloud save failed", e);
      // Keep the edit on screen (draft preserved); retrySave() resends it.
      set({
        save: "failed",
        saveError:
          "Не сохранилось: нет связи с аккаунтом. Изменения остаются на экране — нажмите «Повторить».",
      });
      return false;
    }
  });
  queue = run.catch(() => false);
  return run;
}
export const retrySave = () => flush();

/** Applies a change immediately and saves it. Resolves true only after server acknowledgement. */
export function update(fn: (d: Data) => Data): Promise<boolean> {
  if (state.status !== "ready" || !state.userId) {
    toast.error("Данные аккаунта ещё загружаются — попробуйте через секунду");
    return Promise.resolve(false);
  }
  set({ data: fn(state.data) });
  return flush();
}

export function upsert<K extends Coll>(k: K, item: Data[K][number]) {
  return update((d) => {
    const list = d[k] as Array<{ id: string }>;
    const exists = list.some((x) => x.id === item.id);
    const next = exists ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
    return { ...d, [k]: next };
  });
}
export function remove(k: Coll, id: string) {
  return update((d) => ({ ...d, [k]: (d[k] as Array<{ id: string }>).filter((x) => x.id !== id) }));
}
export function setSettings(patch: Partial<Settings>) {
  return update((d) => ({ ...d, settings: fixedProfile({ ...d.settings, ...patch }) }));
}
export function setKids(kids: Kids) {
  return update((d) => ({ ...d, kids }));
}

/** Refresh from the account (e.g. on tab focus) only when nothing is unsaved, so pending edits are never clobbered. */
export async function refreshIfIdle() {
  const userId = state.userId;
  const my = gen;
  if (!userId || state.status !== "ready" || state.save !== "saved") return;
  try {
    const r = await backend.load(userId);
    if (my !== gen || state.save !== "saved" || state.data !== acked) return;
    const data = fromRows(r.items, r.docs);
    acked = data;
    set({ data });
  } catch {
    /* keep current view */
  }
}

/** Deletes every record and setting of the signed-in account (after explicit confirmation in the UI). */
export async function clearAll(): Promise<boolean> {
  const userId = state.userId;
  const my = gen;
  if (!userId) return false;
  await queue;
  try {
    await backend.wipe(userId);
    if (my !== gen) return false;
    acked = DEFAULTS;
    set({ data: DEFAULTS, save: "saved", saveError: null });
    return true;
  } catch {
    return false;
  }
}

export const newId = () => crypto.randomUUID();

export function useData(): Data {
  return useSyncExternalStore(subscribe, getData, getServerData);
}

export function useStoreState(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
export function useReady(): boolean {
  return useStoreState().status === "ready";
}

/** Fictional sample set, dated relative to today and always flagged demo. */
export function buildDemo(today: string): Omit<Data, "settings" | "kids"> {
  return {
    notes: [
      {
        id: "demo-n1",
        title: "Пример: идеи на выходные",
        body: "Парк, блинчики, настольная игра.",
        pinned: true,
        updatedAt: 0,
        demo: true,
      },
      {
        id: "demo-n2",
        title: "Пример: подарок",
        body: "Книга про космос для племянника.",
        pinned: false,
        updatedAt: 0,
        demo: true,
      },
    ],
    tasks: [
      {
        id: "demo-t1",
        title: "Встреча с мисс Фило",
        done: false,
        due: today,
        start: "16:00",
        end: "16:30",
        place: "Школа · Альберт",
        remind: true,
        createdAt: 0,
        demo: true,
      },
      {
        id: "demo-t2",
        title: "Домашнее задание",
        done: true,
        due: today,
        start: "17:00",
        end: "17:40",
        place: "Дома · Альберт",
        createdAt: 0,
        demo: true,
      },
      {
        id: "demo-t3",
        title: "Бассейн",
        done: true,
        due: today,
        start: "18:00",
        end: "19:00",
        place: "Спорткомплекс · тренировка",
        createdAt: 0,
        demo: true,
      },
      {
        id: "demo-t4",
        title: "Семейный ужин",
        done: false,
        due: today,
        start: "20:00",
        end: "21:00",
        place: "Дома",
        remind: true,
        createdAt: 0,
        demo: true,
      },
    ],
    events: [
      {
        id: "demo-e1",
        title: "Занятие Лауры — Taktikum",
        date: today,
        start: "09:00",
        end: "10:00",
        place: "Учёба · студия",
        demo: true,
      },
      {
        id: "demo-e2",
        title: "Встреча с мисс Фило",
        date: today,
        start: "16:00",
        end: "16:30",
        place: "Школа · Альберт",
        demo: true,
      },
      {
        id: "demo-e4",
        title: "Альберт — английский с Лизой",
        date: today,
        start: "18:00",
        end: "20:00",
        place: "Учёба · 2 часа",
        demo: true,
      },
      {
        id: "demo-e5",
        title: "Swimming — Альберт",
        date: today,
        start: "07:40",
        end: "07:50",
        place: "Бассейн · взять всё",
        demo: true,
      },
      {
        id: "demo-e3",
        title: "Ужин всей семьёй",
        date: today,
        start: "19:00",
        end: "19:30",
        place: "Дома",
        demo: true,
      },
    ],
    trips: [
      {
        id: "demo-tr1",
        title: "Пример: выходные у моря",
        start: addDays(today, 10),
        end: addDays(today, 12),
        route: "Мадрид → Валенсия",
        note: "Вымышленный план для демонстрации.",
        demo: true,
      },
    ],
    holidays: [
      {
        id: "demo-h1",
        title: "Пример: школьный перерыв",
        start: addDays(today, 20),
        end: addDays(today, 24),
        demo: true,
      },
    ],
  };
}

/** Data as shown: user items plus the sample set when demo mode is on. */
export function useView(): Data & { today: string } {
  const data = useData();
  const today = todayKey();
  return useMemo(() => ({ ...data, today }), [data, today]);
}
