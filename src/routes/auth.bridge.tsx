import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/head";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export const Route = createFileRoute("/auth/bridge")({
  head: () => pageHead("Возврат в MindBloom", "Межсайтовая передача сессии отключена."),
  validateSearch: (s: Record<string, unknown>): { return_to?: string; next?: string } => ({
    ...(typeof s["return_to"] === "string" ? { return_to: s["return_to"] } : {}),
    ...(typeof s["next"] === "string" ? { next: oauthReturnPath(s["next"]) } : {}),
  }),
  component: AuthBridge,
});

/** Former cross-site session hand-off — tokens are never forwarded. */
function AuthBridge() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">Передача сессии между сайтами отключена</h1>
        <p className="mt-3 text-muted-foreground">
          Для безопасности токены входа больше не пересылаются на другой адрес. Откройте демонстрацию
          или войдите на этом же сайте.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/demo" className="mb-btn mb-btn-primary">
            Демонстрация без входа
          </Link>
          <Link to="/auth" className="mb-btn border border-line bg-card">
            Экран входа
          </Link>
        </div>
      </div>
    </main>
  );
}
