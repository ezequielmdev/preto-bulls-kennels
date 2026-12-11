import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV_CONFIG, isSupabaseConfigured } from '@/config/env';

let cachedClient: SupabaseClient | null = null;

/**
 * Cliente Supabase usando EXCLUSIVAMENTE a chave pública (anon/publishable).
 * Toda proteção de leitura/escrita é aplicada pelas políticas RLS do PostgreSQL.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(ENV_CONFIG.supabaseUrl, ENV_CONFIG.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      global: {
        headers: {
          'X-Client-Info': 'preto-bulls-kennels-web',
        },
      },
    });
  }

  return cachedClient;
}

export function requireSupabaseClient(): SupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Backend Supabase não configurado neste ambiente. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
    );
  }
  return client;
}
