import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null | undefined = undefined;

function isTestEnvironment(): boolean {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) {
    return true;
  }
  if (typeof import.meta !== 'undefined') {
    const mode = (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE;
    if (mode === 'test') return true;
  }
  return false;
}

export function getSupabaseConfig(): { url: string; key: string } | null {
  if (isTestEnvironment()) {
    return null;
  }
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const url = env?.VITE_SUPABASE_URL?.trim();
  const key = env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    return null;
  }
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient !== undefined) {
    return cachedClient;
  }
  const cfg = getSupabaseConfig();
  if (!cfg) {
    cachedClient = null;
    return null;
  }
  cachedClient = createClient(cfg.url, cfg.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 30,
      },
    },
  });
  return cachedClient;
}
