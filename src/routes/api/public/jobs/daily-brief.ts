import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Hourly managed schedule (Europe/Madrid):
// - 07:00 and 16:00 → sync Gmail + Calendar for every connected account (app may be closed).
// - At the user's chosen hour → build the daily brief when enabled (once per day).
// Kids schedule and tasks already live in the account cloud store; syncing Google keeps mail/calendar fresh.
export const Route = createFileRoute("/api/public/jobs/daily-brief")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { madridNow, syncCalendar, syncMail, buildBrief, hasAnyConnection } = await import(
          "@/lib/google.server"
        );
        const { day, hour } = madridNow();
        const hh = `${String(hour).padStart(2, "0")}:00`;
        const SYNC_HOURS = new Set([7, 16]);
        let synced = 0;
        let briefs = 0;

        if (SYNC_HOURS.has(hour)) {
          const users = new Set<string>();
          const { data: links } = await supabaseAdmin
            .from("google_account_links")
            .select("user_id")
            .not("connection_key_ciphertext", "is", null)
            .limit(500);
          for (const row of links ?? []) users.add(row.user_id);
          const { data: legacy } = await supabaseAdmin
            .from("app_user_connections")
            .select("user_id")
            .limit(500);
          for (const row of legacy ?? []) users.add(row.user_id);

          for (const userId of users) {
            try {
              await syncCalendar(userId);
            } catch {
              /* recorded per account */
            }
            try {
              await syncMail(userId);
            } catch {
              /* recorded per account */
            }
            synced++;
          }
        }

        const { data: due } = await supabaseAdmin
          .from("user_settings")
          .select("user_id,last_scheduled_date")
          .eq("daily_enabled", true)
          .eq("daily_time", hh)
          .limit(200);
        for (const u of due ?? []) {
          if (u.last_scheduled_date === day) continue;
          if (!(await hasAnyConnection(u.user_id))) continue;
          await supabaseAdmin
            .from("user_settings")
            .update({ last_scheduled_date: day })
            .eq("user_id", u.user_id);
          if (!SYNC_HOURS.has(hour)) {
            try {
              await syncCalendar(u.user_id);
            } catch {
              /* recorded per account */
            }
            try {
              await syncMail(u.user_id);
            } catch {
              /* recorded per account */
            }
          }
          try {
            await buildBrief(u.user_id);
            briefs++;
          } catch (e) {
            console.error("scheduled brief failed", u.user_id, e instanceof Error ? e.message : e);
          }
        }

        return Response.json({ ok: true, synced, processed: briefs });
      },
    },
  },
});
