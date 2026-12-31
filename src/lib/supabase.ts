import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;
let cachedKeySignature: string | null = null;

/**
 * Returns a server-side Supabase client if credentials are configured.
 * Prefers SUPABASE_SERVICE_ROLE_KEY (server-only) over the anon key.
 * Never call this module from client components.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) {
    return null;
  }

  const signature = `${url}:${key.slice(0, 8)}:${key.length}`;
  if (cachedClient && cachedKeySignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedKeySignature = signature;

  return cachedClient;
}
