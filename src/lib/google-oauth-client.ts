import { googleOAuthError, type ConnectorId } from "./google-config";

/** Each waiter is bound to its own popup, same origin, and expected product. */
export function waitForGoogleOAuth(popup: Window, connector: ConnectorId) {
  let cleanup = () => {};
  const promise = new Promise<string | null>((resolve, reject) => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (event.origin !== window.location.origin || event.source !== popup || data?.connectorId !== connector) return;
      if (data.type !== "appUserConnectorOAuthComplete" && data.type !== "appUserConnectorOAuthFailed") return;
      cleanup();
      if (data.type === "appUserConnectorOAuthFailed") { reject(new Error(googleOAuthError(data.error))); return; }
      if (data.code === null) { resolve(null); return; }
      if (typeof data.code !== "string" || !data.code.length || data.code.length > 2000) { reject(new Error("Нет кода подтверждения Google. Попробуйте снова.")); return; }
      resolve(data.code);
    };
    const poll = window.setInterval(() => { if (popup.closed) { cleanup(); reject(new Error("Окно Google закрыто до завершения подключения. Попробуйте снова.")); } }, 500);
    const deadline = window.setTimeout(() => { cleanup(); popup.close(); reject(new Error("Google не завершил подключение вовремя. Попробуйте снова.")); }, 120_000);
    cleanup = () => { window.removeEventListener("message", onMessage); window.clearInterval(poll); window.clearTimeout(deadline); };
    window.addEventListener("message", onMessage);
  });
  return { promise, cancel: cleanup };
}