import { defineTool } from "@lovable.dev/mcp-js";
import { deleteRecord } from "../records";
import { deleteShape } from "../schemas";

export default defineTool({
  name: "delete_event",
  title: "Delete event",
  description: "Delete one event only in your authorized MindBloom account after explicit user confirmation.",
  inputSchema: deleteShape,
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => deleteRecord(ctx, "events", input.id, input.confirm),
});
