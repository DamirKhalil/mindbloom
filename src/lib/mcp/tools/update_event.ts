import { defineTool } from "@lovable.dev/mcp-js";
import { updateRecord } from "../records";
import { updateEventShape, patchEvent } from "../schemas";

export default defineTool({
  name: "update_event",
  title: "Update event",
  description: "Update an existing event only in your authorized MindBloom account, preserving fields omitted from the request.",
  inputSchema: updateEventShape,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => updateRecord(ctx, "events", input.id, data => patchEvent(data, input)),
});
