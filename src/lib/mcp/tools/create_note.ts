import { defineTool } from "@lovable.dev/mcp-js";
import { createRecord } from "../records";
import { createNoteShape, newNote } from "../schemas";

export default defineTool({
  name: "create_note",
  title: "Create note",
  description: "Create a note only in your authorized MindBloom account; supply an optional UUID for safe retries.",
  inputSchema: createNoteShape,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: (input, ctx) => createRecord(ctx, "notes", newNote(input, input.id ?? crypto.randomUUID())),
});
