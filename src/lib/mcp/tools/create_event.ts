import { defineTool } from "@lovable.dev/mcp-js";
import { createRecord } from "../records";
import { createEventShape, eventData } from "../schemas";

export default defineTool({
  name: "create_event",
  title: "Create event",
  description: "Create a event only in your authorized MindBloom account; supply an optional UUID for safe retries.",
  inputSchema: createEventShape,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: (input, ctx) => createRecord(ctx, "events", eventData({ ...input, id: input.id ?? crypto.randomUUID() })),
});
