import { createFileRoute } from "@tanstack/react-router";

// Popup landing page after Google consent. No auth: it only relays the one-time code to the opener,
// which exchanges it through an authenticated server function. Never logs the query string.
export const Route = createFileRoute("/api/public/oauth/google/return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const connectorId = (url.searchParams.get("connector_id") ?? "").replace(/[^a-z_]/g, "");
        const code = url.searchParams.get("code") ?? "";
        const success = url.searchParams.get("success") === "true";
        const noOffline = url.searchParams.get("offline_access_allowed") === "false";
        const error = (url.searchParams.get("error") ?? "oauth_failed").replace(/[^a-z_]/gi, "").slice(0, 80);
        const result = success && noOffline ? { success: true, connectorId, code: null } : success && code ? { success: true, connectorId, code } : { success: false, connectorId, code: null, error };
        const safeJson = JSON.stringify(result).replace(/</g, "\\u003c");
        const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>MindBloom</title></head><body style="font-family:system-ui;padding:24px">
<p>${result.success ? "Готово, окно закроется…" : "Не удалось подключить. Закройте окно и попробуйте снова."}</p>
<script>const r=${safeJson};history.replaceState(null,"",location.pathname);if(window.opener&&window.opener!==window){window.opener.postMessage({type:r.success?"appUserConnectorOAuthComplete":"appUserConnectorOAuthFailed",connectorId:r.connectorId,code:r.code,error:r.error},window.location.origin);}window.close();</script></body></html>`;
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
      },
    },
  },
});
