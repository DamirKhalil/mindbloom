import { defineTool } from "@lovable.dev/mcp-js";
import { readRecords } from "../records";
import { readShape } from "../schemas";

export default defineTool({
  name: "read_notes",
  title: "Read notes",
  description: "Read your own MindBloom notes; provide an ID for the complete record or omit it for paginated summaries.",
  inputSchema: readShape,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: (input, ctx) => readRecords(ctx, "notes", input),
});
