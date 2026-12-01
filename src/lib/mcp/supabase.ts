import { createClient } from "@supabase/supabase-js";
import { ToolError, type ToolContext } from "@lovable.dev/mcp-js";
import type { Database } from "@/integrations/supabase/types";

export function verifiedOwner(ctx: ToolContext): string {
  const owner = ctx.getUserId();
  if (!ctx.isAuthenticated() || !ctx.getToken() || !ctx.getClientId() || !owner) throw new ToolError("Connect your MindBloom account using OAuth first.");
  return owner;
}

/** Caller bearer and existing owner-only RLS; no admin or browser session client. */
export function supabaseForUser(ctx: ToolContext) {
  verifiedOwner(ctx);
  const token = ctx.getToken();
  if (!token) throw new ToolError("OAuth authorization is missing.");
  const url = process.env["SUPABASE_URL"] ?? import.meta.env["VITE_SUPABASE_URL"];
  let key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!key && process.env["SUPABASE_PUBLISHABLE_KEYS"]) {
    try {
      const values: unknown = JSON.parse(process.env["SUPABASE_PUBLISHABLE_KEYS"] ?? "{}");
      if (values && typeof values === "object") key = Object.values(values).find((v): v is string => typeof v === "string" && v.startsWith("sb_publishable_"));
    } catch { /* Other configured keys may still be valid. */ }
  }
  key ??= process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) throw new ToolError("The account service is not configured.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}