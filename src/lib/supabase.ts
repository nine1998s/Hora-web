import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "./config";

let cachedAdmin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (process.env.VITEST === "true" || !isSupabaseConfigured()) return null;
  if (!cachedAdmin) {
    cachedAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return cachedAdmin;
}

const PRIVATE_STATE_TABLE = "horary_settings";

function assertPrivateKey(key: string): void {
  if (!key.startsWith("private:")) {
    throw new Error(`Private state key must start with "private:": ${key}`);
  }
}

/**
 * Reads a server-only JSONB state document from `public.horary_settings`.
 * RLS on that table only grants public SELECT to `key = 'public_trial_config'`;
 * all `private:*` keys are inaccessible to anon/authenticated clients and are
 * only reachable via the server-side `service_role` client.
 */
export async function readPrivateState<T>(key: string): Promise<T | null> {
  assertPrivateKey(key);
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  const { data, error } = await sb
    .from(PRIVATE_STATE_TABLE)
    .select("value")
    .eq("key", key)
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase read failed for "${key}": ${error.message}`);
  }
  return (data?.value as T | undefined) ?? null;
}

export async function writePrivateState<T>(key: string, value: T): Promise<void> {
  assertPrivateKey(key);
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { error } = await sb.from(PRIVATE_STATE_TABLE).upsert(
    {
      key,
      value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) {
    throw new Error(`Supabase write failed for "${key}": ${error.message}`);
  }
}
