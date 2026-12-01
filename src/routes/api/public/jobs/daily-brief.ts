import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Hourly managed schedule. Runs users whose chosen Madrid hour is now, who switched the daily brief on,
// have at least one Google connection, and were not processed today. Uses stored per-user connection keys
// (offline access), never a browser session.
export const Route = createFileRoute("/api/public/jobs/daily-brief")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { madridNow, syncCalendar, syncMail, buildBrief, hasAnyConnection } = await import("@/lib/google.server");
        const { day, hour } = madridNow();
        const hh = `${String(hour).padStart(2, "0")}:00`;
        const { data: due } = await supabaseAdmin.from("user_settings").select("user_id,last_scheduled_date").eq("daily_enabled", true).eq("daily_time", hh).limit(200);
        let done = 0;
        for (const u of due ?? []) {
          if (u.last_scheduled_date === day) continue;
          if (!(await hasAnyConnection(u.user_id))) continue;
          await supabaseAdmin.from("user_settings").update({ last_scheduled_date: day }).eq("user_id", u.user_id);
          try { await syncCalendar(u.user_id); } catch { /* recorded per account */ }
          try { await syncMail(u.user_id); } catch { /* recorded per account */ }
          try { await buildBrief(u.user_id); done++; } catch (e) { console.error("scheduled brief failed", u.user_id, e instanceof Error ? e.message : e); }
        }
        return Response.json({ ok: true, processed: done });
      },
    },
  },
});
