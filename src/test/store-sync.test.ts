import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
import {
  __resetForTests, __setBackend, clearAll, confirmImport, declineImport, importDoneKey, OWNER_KEY, remove, resetStore,
  retrySave, startCloud, STORAGE_KEY, upsert, type Backend, type ItemRow,
} from "@/lib/store";
import { childrenOn, type Kids } from "@/lib/kids";

/** In-memory account DB per user, with optional failure/delay injection. */
function fakeDb() {
  const rows = new Map<string, Map<string, ItemRow>>();
  const docs = new Map<string, Map<string, unknown>>();
  const u = (id: string) => { if (!rows.has(id)) rows.set(id, new Map()); if (!docs.has(id)) docs.set(id, new Map()); return { r: rows.get(id)!, d: docs.get(id)! }; };
  const ctl = { fail: false, delays: [] as number[], writes: 0 };
  const b: Backend = {
    async load(id) { const x = u(id); return { items: [...x.r.values()], docs: [...x.d].map(([key, data]) => ({ key, data })) }; },
    async write(id, ops) {
      ctl.writes++;
      const wait = ctl.delays.shift() ?? 0;
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (ctl.fail) throw new Error("offline");
      const x = u(id);
      for (const o of ops.ups) x.r.set(`${o.coll}:${o.item_id}`, { coll: o.coll, item_id: o.item_id, data: o.data });
      for (const d of ops.dels) for (const i of d.ids) x.r.delete(`${d.coll}:${i}`);
      for (const d of ops.docs) x.d.set(d.key, d.data);
    },
    async insertIfMissing(id, { items }) { const x = u(id); for (const i of items) { const k = `${i.coll}:${i.item_id}`; if (!x.r.has(k)) x.r.set(k, { coll: i.coll, item_id: i.item_id, data: i.data }); } },
    async wipe(id) { rows.delete(id); docs.delete(id); },
  };
  return { b, ctl, items: (id: string) => [...u(id).r.values()] };
}
const note = (id: string, title: string) => ({ id, title, body: "", pinned: false, updatedAt: 1 });
const ALBERT = { id: "ev-albert", title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00" };
let db: ReturnType<typeof fakeDb>;

beforeEach(() => { localStorage.clear(); __resetForTests(); db = fakeDb(); __setBackend(db.b); });

describe("account sync", () => {
  it("create, edit, delete persist and are seen by a second device", async () => {
    await startCloud("u1");
    expect(await upsert("notes", note("n1", "a"))).toBe(true);
    expect(await upsert("notes", note("n1", "b"))).toBe(true);
    resetStore(); await startCloud("u1"); // "second browser"
    expect(db.items("u1").map((r) => (r.data as { title: string }).title)).toEqual(["b"]);
    expect(await remove("notes", "n1")).toBe(true);
    expect(db.items("u1")).toEqual([]);
  });

  it("rapid updates: the last edit wins even if an earlier write is slow", async () => {
    await startCloud("u1");
    db.ctl.delays = [30, 0];
    const p1 = upsert("notes", note("n1", "first"));
    const p2 = upsert("notes", note("n1", "second"));
    const p3 = upsert("notes", note("n1", "third"));
    expect(await Promise.all([p1, p2, p3])).toEqual([true, true, true]);
    expect((db.items("u1")[0]!.data as { title: string }).title).toBe("third");
  });

  it("offline save reports failure, keeps the text on screen, and retry saves it", async () => {
    await startCloud("u1");
    db.ctl.fail = true;
    expect(await upsert("notes", note("n1", "черновик"))).toBe(false);
    expect(db.items("u1")).toEqual([]);
    db.ctl.fail = false;
    expect(await retrySave()).toBe(true);
    expect((db.items("u1")[0]!.data as { title: string }).title).toBe("черновик");
  });

  it("a stale save from the previous account never writes into or switches to it", async () => {
    await startCloud("u1");
    db.ctl.delays = [30];
    const p = upsert("notes", note("n1", "u1 note"));
    resetStore(); await startCloud("u2");
    await p;
    expect(db.items("u2")).toEqual([]);
  });
});

describe("legacy browser import", () => {
  const seed = () => localStorage.setItem(STORAGE_KEY, JSON.stringify({ events: [ALBERT, { id: "d", title: "x", date: "2026-11-29", demo: true }], notes: "garbage", tasks: [null, 5] }));

  it("is only offered, imports once with the exact event, and deleted items never resurrect", async () => {
    seed();
    await startCloud("u1");
    expect(db.items("u1")).toEqual([]); // nothing imported without consent
    expect(await confirmImport()).toBe(true);
    expect(db.items("u1").map((r) => r.data)).toEqual([ALBERT]); // date 29, no end, demo/garbage skipped
    expect(await remove("events", "ev-albert")).toBe(true);
    resetStore(); await startCloud("u1");
    expect(db.items("u1")).toEqual([]);
    expect(await clearAll()).toBe(true);
    resetStore(); await startCloud("u1");
    expect(db.items("u1")).toEqual([]);
  });

  it("never offers another account's browser data", async () => {
    seed(); localStorage.setItem(OWNER_KEY, "u1");
    await startCloud("u2");
    expect(await confirmImport()).toBe(false);
    expect(db.items("u2")).toEqual([]);
  });

  it("declining is remembered for this account", async () => {
    seed(); await startCloud("u1"); declineImport();
    expect(localStorage.getItem(importDoneKey("u1"))).toBe("declined");
  });

  it("survives denied storage", async () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("SecurityError"); });
    await startCloud("u1");
    expect(await upsert("notes", note("n1", "ok"))).toBe(true);
    spy.mockRestore();
  });
});

describe("children kit on cancelled school days", () => {
  const kids: Kids = { children: [{ name: "Альберт", school: { start: "09:00", end: "16:45" }, lessons: { wed: [{ title: "Математика" }] }, clubs: [{ day: "wed", title: "Плавание", start: "18:00" }], kit: { sport: ["wed"], swim: [] } }], exceptions: [] };
  it("manual sport kit disappears on a holiday, a remaining swimming club still asks for swim kit", () => {
    const [a] = childrenOn(kids, "2026-12-02", "Каникулы");
    expect(a!.sport).toBe(false);
    expect(a!.swim).toBe(true);
  });
  it("manual kit stays on a normal school day", () => {
    expect(childrenOn(kids, "2026-12-02", null)[0]!.sport).toBe(true);
  });
});
