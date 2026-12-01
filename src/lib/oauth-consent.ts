import { supabase } from "@/integrations/supabase/client";

export async function consentDetails(id: string) {
  if (!id) throw new Error("В ссылке нет запроса подключения. Начните подключение заново в ChatGPT.");
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) throw new Error("Запрос подключения недействителен, истёк или сервис авторизации недоступен. Начните подключение заново.");
  return data;
}

export async function consentDecision(id: string, approve: boolean): Promise<string> {
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) throw new Error(approve ? "Не удалось разрешить подключение. Попробуйте снова." : "Не удалось отменить подключение. Попробуйте снова.");
  return data.redirect_url;
}