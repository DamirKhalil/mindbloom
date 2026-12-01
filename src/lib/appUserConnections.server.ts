import { encryptConnectionKey, decryptConnectionKey } from "@/lib/connectionKeyCrypto.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function saveConnectionKeyForUser(userId: string, connectorId: string, connectionAPIKey: string) {
  const db = await admin();
  const { error } = await db.from("app_user_connections").upsert(
    { user_id: userId, connector_id: connectorId, connection_key_ciphertext: encryptConnectionKey(connectionAPIKey), updated_at: new Date().toISOString() },
    { onConflict: "user_id,connector_id" },
  );
  if (error) throw error;
}

export async function getConnectionKeyForUser(userId: string, connectorId: string) {
  const db = await admin();
  const { data, error } = await db.from("app_user_connections").select("connection_key_ciphertext").eq("user_id", userId).eq("connector_id", connectorId).maybeSingle();
  if (error) throw error;
  return data ? decryptConnectionKey(data.connection_key_ciphertext) : null;
}

export async function deleteConnectionKeyForUser(userId: string, connectorId: string) {
  const db = await admin();
  const { error } = await db.from("app_user_connections").delete().eq("user_id", userId).eq("connector_id", connectorId);
  if (error) throw error;
}

export async function setStatus(userId: string, connectorId: string, patch: { status: string; error?: string | null; connected_at?: string; last_sync_at?: string }) {
  const db = await admin();
  const { error } = await db.from("connector_status").upsert({ user_id: userId, connector_id: connectorId, error: null, ...patch }, { onConflict: "user_id,connector_id" });
  if (error) throw error;
}
