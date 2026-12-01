import { defineTool } from "@lovable.dev/mcp-js";
import { updateRecord } from "../records";
import { updateNoteShape, patchNote } from "../schemas";

export default defineTool({
  name: "update_note",
  title: "Update note",
  description: "Update an existing note only in your authorized MindBloom account, preserving fields omitted from the request.",
  inputSchema: updateNoteShape,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => updateRecord(ctx, "notes", input.id, data => patchNote(data, input)),
});
