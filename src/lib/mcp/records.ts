import { ToolError, type ToolContext, type ToolHandlerResult } from "@lovable.dev/mcp-js";
import type { Json } from "@/integrations/supabase/types";
import { supabaseForUser, verifiedOwner } from "./supabase";
import { eventData, noteData } from "./schemas";

type Collection = "notes" | "events";
const result = (data: unknown): ToolHandlerResult => ({ content: [{ type: "text", text: JSON.stringify(data) }] });
const parseRecord = (coll: Collection, data: unknown) => coll === "notes" ? noteData(data) : eventData(data);
function serviceError(error: unknown) { if (error) throw new ToolError("Could not access your account records. Retry later."); }

export async function readRecords(ctx: ToolContext, coll: Collection, input: { id?: string | undefined; limit: number; offset: number }) {
  const owner = verifiedOwner(ctx);
  const db = supabaseForUser(ctx);
  let query = db.from("user_items").select("item_id,data,updated_at").eq("user_id", owner).eq("coll", coll).order("updated_at", { ascending: false });
  if (input.id) query = query.eq("item_id", input.id);
  const { data, error } = await query.range(input.offset, input.offset + (input.id ? 1 : input.limit) - 1);
  serviceError(error);
  if (input.id && !data?.length) throw new ToolError("Record not found in your account.");
  return result({ records: (data ?? []).map(row => {
    const record = parseRecord(coll, row.data);
    if (input.id) return record;
    if ("body" in record) return { id: record.id, title: record.title, body: record.body.slice(0, 300), pinned: record.pinned, updatedAt: record.updatedAt };
    return { id: record.id, title: record.title, date: record.date, start: record.start, end: record.end, place: record.place };
  }), nextOffset: !input.id && data?.length === input.limit ? input.offset + input.limit : null, timezone: "Europe/Madrid" });
}

export async function createRecord(ctx: ToolContext, coll: Collection, record: ReturnType<typeof parseRecord>) {
  const owner = verifiedOwner(ctx);
  const db = supabaseForUser(ctx);
  const { error } = await db.from("user_items").upsert({ user_id: owner, coll, item_id: record.id, data: record as Json }, { onConflict: "user_id,coll,item_id", ignoreDuplicates: true });
  serviceError(error);
  const { data, error: readError } = await db.from("user_items").select("data").eq("user_id", owner).eq("coll", coll).eq("item_id", record.id).maybeSingle();
  serviceError(readError);
  if (!data) throw new ToolError("The save could not be confirmed.");
  const saved = parseRecord(coll, data.data);
  const comparable = (value: ReturnType<typeof parseRecord>) => { const { updatedAt: _timestamp, ...rest } = { updatedAt: 0, ...value }; return JSON.stringify(rest); };
  if (comparable(saved) !== comparable(record)) throw new ToolError("This ID already belongs to a different record. Use a new ID.");
  return result({ record: saved });
}

export async function updateRecord(ctx: ToolContext, coll: Collection, id: string, patch: (data: unknown) => ReturnType<typeof parseRecord>) {
  const owner = verifiedOwner(ctx);
  const db = supabaseForUser(ctx);
  const { data, error } = await db.from("user_items").select("data,updated_at").eq("user_id", owner).eq("coll", coll).eq("item_id", id).maybeSingle();
  serviceError(error);
  if (!data) throw new ToolError("Record not found in your account.");
  let next: ReturnType<typeof parseRecord>;
  try { next = patch(data.data); } catch (error) { throw new ToolError(error instanceof Error ? error.message : "Invalid record change."); }
  const { data: saved, error: writeError } = await db.from("user_items").update({ data: next as Json, updated_at: new Date().toISOString() }).eq("user_id", owner).eq("coll", coll).eq("item_id", id).eq("updated_at", data.updated_at).select("item_id");
  serviceError(writeError);
  if (!saved?.length) throw new ToolError("The record changed meanwhile. Read it again before updating.");
  return result({ record: next });
}

export async function deleteRecord(ctx: ToolContext, coll: Collection, id: string, confirm: boolean) {
  const owner = verifiedOwner(ctx);
  if (confirm !== true) throw new ToolError("Explicit confirmation is required to delete this record.");
  const db = supabaseForUser(ctx);
  const { data, error } = await db.from("user_items").delete().eq("user_id", owner).eq("coll", coll).eq("item_id", id).select("item_id");
  serviceError(error);
  if (!data?.length) throw new ToolError("Record not found in your account.");
  return result({ deleted: id });
}