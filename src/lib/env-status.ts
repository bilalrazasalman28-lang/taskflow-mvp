import type { HealthStatus } from "@/types/task";

export const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4o-mini";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key);
}

export function isOpenRouterConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}

export function getOpenRouterModel(): string {
  return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
}

export function getHealthStatus(): HealthStatus {
  const supabaseConfigured = isSupabaseConfigured();
  return {
    status: "ok",
    storageMode: supabaseConfigured ? "supabase" : "local",
    supabaseConfigured,
    openRouterConfigured: isOpenRouterConfigured(),
    openRouterModel: getOpenRouterModel(),
    timestamp: new Date().toISOString(),
  };
}
