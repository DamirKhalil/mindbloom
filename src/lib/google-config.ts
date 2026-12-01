/** Minimal scopes. Calendar writing is a separate, explicit, per-account consent. */
export const CALENDAR_READ = "https://www.googleapis.com/auth/calendar.readonly";
export const CALENDAR_EVENTS = "https://www.googleapis.com/auth/calendar.events";
export const GMAIL_READ = "https://www.googleapis.com/auth/gmail.readonly";
export const CONNECTORS = {
  google_mail: { env: "GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY", scopes: [GMAIL_READ] },
  google_calendar: { env: "GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY", scopes: [CALENDAR_READ] },
} as const;
export type ConnectorId = keyof typeof CONNECTORS;
export const WRITE_SCOPES = [CALENDAR_READ, CALENDAR_EVENTS];

export function normEmail(e: string | null | undefined) {
  const v = (e ?? "").trim().toLowerCase();
  return v.replace(/@googlemail\.com$/, "@gmail.com");
}

export function googleOAuthError(value: unknown): string {
  const message = value instanceof Error ? value.message : typeof value === "string" ? value : "";
  if (/access_denied|denied/i.test(message)) return "Вы не разрешили доступ Google. Можно попробовать снова.";
  if (/redirect_uri_mismatch/i.test(message)) return "Google отклонил адрес возврата. Администратору нужно проверить адрес OAuth в Google Cloud.";
  if (/invalid_client|client_not_found|client_not_configured/i.test(message)) return "Клиент Google не настроен или его данные неверны. Нужна настройка администратора.";
  if (/credential_.*expired|invalid_grant/i.test(message)) return "Доступ Google истёк. Подключите сервис заново.";
  if (/offline/i.test(message)) return "Для клиента Google выключен офлайн-доступ. Администратору нужно включить его.";
  if (/closed|закрыто/i.test(message)) return "Окно Google закрыто до завершения подключения. Попробуйте снова.";
  if (/timeout/i.test(message)) return "Google не завершил подключение вовремя. Попробуйте снова.";
  return "Не удалось завершить подключение Google. Проверьте связь и настройку клиента, затем повторите.";
}
