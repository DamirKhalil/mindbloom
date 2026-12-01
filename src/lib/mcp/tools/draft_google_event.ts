import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, verifiedOwner } from "../supabase";

export default defineTool({
  name: "draft_google_event",
  title: "Draft a Google Calendar event",
  description: "Save the user's spoken or typed event request (e.g. 'добавь Дамиру стоматолог завтра с 10 до 11') as a draft in their MindBloom account. It does NOT create a Google event: the user reviews account, calendar, date and times in MindBloom and saves explicitly. Pass the person's name only if the user said it.",
  inputSchema: {
    id: z.string().uuid().optional().describe("Optional retry-safe UUID."),
    text: z.string().trim().min(1).max(500).describe("The user's request, verbatim."),
    account: z.string().trim().max(40).optional().describe("Whose calendar, only if the user named them (e.g. 'Дамир')."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    const owner = verifiedOwner(ctx);
    const db = supabaseForUser(ctx);
    const id = input.id ?? crypto.randomUUID();
    const { error } = await db.from("user_items").upsert({ user_id: owner, coll: "event_drafts", item_id: id, data: { text: input.text, ...(input.account ? { account: input.account } : {}) } }, { onConflict: "user_id,coll,item_id", ignoreDuplicates: true });
    if (error) throw new ToolError("Could not save the draft. Retry later.");
    return { content: [{ type: "text", text: JSON.stringify({ draftId: id, status: "draft_saved", next: "Ask the user to open MindBloom → Календарь → «В Google» to review and save. Nothing was added to Google yet." }) }] };
  },
});
