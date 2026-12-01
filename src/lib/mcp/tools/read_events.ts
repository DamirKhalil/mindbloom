import { defineTool } from "@lovable.dev/mcp-js";
import { readRecords } from "../records";
import { readShape } from "../schemas";

export default defineTool({
  name: "read_events",
  title: "Read events",
  description: "Read your own MindBloom events; provide an ID for the complete record or omit it for paginated summaries.",
  inputSchema: readShape,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => readRecords(ctx, "events", input),
});
