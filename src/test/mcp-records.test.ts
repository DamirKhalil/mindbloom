import { beforeEach, expect, it, vi } from "vitest";
import { ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { createEventShape, eventData, patchEvent, patchNote, deleteShape, createNoteShape, newNote } from "@/lib/mcp/schemas";

const mocks = vi.hoisted(() => ({ client: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.client }));
import { verifiedOwner } from "@/lib/mcp/supabase";
import { createRecord, deleteRecord, readRecords, updateRecord } from "@/lib/mcp/records";

function caller(owner = "caller-a", client = true) {
  const ctx = new ToolContext(undefined);
  vi.spyOn(ctx, "isAuthenticated").mockReturnValue(true);
  vi.spyOn(ctx, "getUserId").mockReturnValue(owner);
  vi.spyOn(ctx, "getClientId").mockReturnValue(client ? "test-oauth-client" : undefined);
  vi.spyOn(ctx, "getToken").mockReturnValue("opaque-unit-test-value");
  return ctx;
}
beforeEach(() => { mocks.client.mockReset(); vi.stubEnv("SUPABASE_URL", "https://account.invalid"); vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_unit_test"); });

it("rejects unsigned callers and ordinary sessions without OAuth client_id before database access", async () => {
  expect(() => verifiedOwner(new ToolContext(undefined))).toThrow("OAuth");
  await expect(readRecords(caller("caller-a", false), "notes", { limit: 20, offset: 0 })).rejects.toThrow("OAuth");
  expect(mocks.client).not.toHaveBeenCalled();
});
it("event creation keeps 2026-11-29 17:00 Madrid with no invented end", () => {
  const input = z.object(createEventShape).parse({ title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00" });
  expect(eventData({ ...input, id: "test-event" })).toEqual({ id: "test-event", title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00" });
});
it("event updates preserve omitted time/location and only clear explicitly null fields", () => {
  const old = { id: "one", title: "Урок", date: "2026-11-29", start: "17:00", place: "Студия" };
  expect(patchEvent(old, { id: "one", title: "Новый урок" })).toEqual({ ...old, title: "Новый урок" });
  expect(patchEvent(old, { id: "one", place: null })).not.toHaveProperty("place");
});
it("rejects invalid days and end-before-start", () => {
  expect(z.object(createEventShape).safeParse({ title: "Урок", date: "2026-02-30" }).success).toBe(false);
  expect(() => eventData({ id: "one", title: "Урок", date: "2026-11-29", start: "17:00", end: "16:00" })).toThrow();
});
it("note creation derives title, and title-only edit preserves body", () => {
  const note = newNote(z.object(createNoteShape).parse({ text: "Купить хлеб. Проверить уроки." }), "one");
  expect(note.title).toBe("Купить хлеб");
  expect(patchNote(note, { id: "one", title: "Список" }).body).toBe("Купить хлеб. Проверить уроки.");
});
it("requires explicit confirmation for deletion", async () => {
  expect(z.object(deleteShape).safeParse({ id: "one", confirm: false }).success).toBe(false);
  await expect(deleteRecord(caller(), "notes", "one", false)).rejects.toThrow("confirmation");
  expect(mocks.client).not.toHaveBeenCalled();
});

function queryFixture(responses: unknown[]) {
  const queries: { filters: [string, unknown][]; operation: string }[] = [];
  mocks.client.mockImplementation(() => ({ from(table: string) {
    expect(table).toBe("user_items");
    const capture = { filters: [] as [string, unknown][], operation: "read" }; queries.push(capture);
    const chain = {
      select() { return chain; }, eq(key: string, value: unknown) { capture.filters.push([key, value]); return chain; },
      order() { return chain; }, range() { return Promise.resolve(responses.shift()); }, maybeSingle() { return Promise.resolve(responses.shift()); },
      delete() { capture.operation = "delete"; return chain; },
      update() { capture.operation = "update"; return chain; },
      upsert(_data: unknown, options: { ignoreDuplicates: boolean }) { expect(options.ignoreDuplicates).toBe(true); return Promise.resolve(responses.shift()); },
      then(resolve: (result: unknown) => unknown) { return Promise.resolve(responses.shift()).then(resolve); },
    }; return chain;
  } }));
  return queries;
}
it("reads use caller ownership, not a record ID's apparent owner", async () => {
  const queries = queryFixture([{ data: [], error: null }]);
  await expect(readRecords(caller("caller-b"), "notes", { id: "caller-a-record", limit: 20, offset: 0 })).rejects.toThrow("not found");
  expect(queries[0]?.filters).toContainEqual(["user_id", "caller-b"]);
  expect(queries[0]?.filters).toContainEqual(["coll", "notes"]);
});
it("update version conflict never reports success", async () => {
  const queries = queryFixture([{ data: { data: { id: "one", title: "Note", body: "Body", pinned: false, updatedAt: 1 }, updated_at: "version-1" }, error: null }, { data: [], error: null }]);
  await expect(updateRecord(caller(), "notes", "one", old => patchNote(old, { id: "one", title: "Changed" }))).rejects.toThrow("changed meanwhile");
  expect(queries[1]?.filters).toContainEqual(["updated_at", "version-1"]);
  expect(queries[1]?.filters).toContainEqual(["user_id", "caller-a"]);
});
it("creation cannot overwrite an existing different record", async () => {
  const record = { id: "one", title: "Note", body: "Body", pinned: false, updatedAt: 1 };
  queryFixture([{ error: null }, { data: { data: { ...record, body: "Different body" } }, error: null }]);
  await expect(createRecord(caller(), "notes", record)).rejects.toThrow("different record");
});