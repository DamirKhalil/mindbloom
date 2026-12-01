import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { KidsReminders } from "@/components/mb/kids-reminders";
import { AppShell } from "@/components/mb/app-shell";
import { isDemoFlagSet } from "@/lib/demo-flag";

export const Route = createFileRoute("/_authenticated")({
  // Keep SSR on so `/` does not fall through to the app 404 on Cursor hosting.
  // Auth is enforced on the client; Cursor Apps already gates the host.
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    if (isDemoFlagSet()) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: () => (
    <AppShell>
      <KidsReminders />
      <Outlet />
    </AppShell>
  ),
});
