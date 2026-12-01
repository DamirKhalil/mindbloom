import { defineTool } from "@lovable.dev/mcp-js";
import { deleteRecord } from "../records";
import { deleteShape } from "../schemas";

export default defineTool({
  name: "delete_note",
  title: "Delete note",
  description: "Delete one note only in your authorized MindBloom account after explicit user confirmation.",
  inputSchema: deleteShape,
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => deleteRecord(ctx, "notes", input.id, input.confirm),
});
