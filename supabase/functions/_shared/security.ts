import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

export function getAllowedOrigins(): string[] {
  const raw = Deno.env.get('ALLOWED_ORIGINS') ?? '';
  return raw
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = getAllowedOrigins();
  const isAllowed =
    allowed.length === 0
      ? origin.startsWith('http://localhost:') || origin.startsWith('https://')
      : allowed.includes(origin);

  return {
    'Access-Control-Allow-Origin': isAllowed && origin ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
}

export function isOriginAllowed(req: Request): boolean {
  const allowed = getAllowedOrigins();
  if (allowed.length === 0) return true;
  const origin = req.headers.get('origin') ?? '';
  return allowed.includes(origin);
}

export function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Configuração interna do servidor incompleta.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function sha256Hex(input: string): Promise<string> {
  const salt = Deno.env.get('RATE_LIMIT_SALT') ?? 'pbk-default-salt';
  const data = new TextEncoder().encode(`${salt}:${input}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown';
}

export function sanitizePlainText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export async function verifyTurnstileToken(token: string | undefined, remoteIp: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  // Se o Turnstile não estiver configurado no ambiente, não bloqueia desenvolvimento local,
  // mas exige verificação estrita sempre que TURNSTILE_SECRET_KEY estiver definida.
  if (!secret) return true;
  if (!token || token.length < 10) return false;

  const formData = new FormData();
  formData.append('secret', secret);
  formData.append('response', token);
  if (remoteIp && remoteIp !== 'unknown') {
    formData.append('remoteip', remoteIp);
  }

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) return false;
  const result = (await res.json()) as { success?: boolean };
  return result.success === true;
}

export interface RateLimitResult {
  allowed: boolean;
  remainingAttempts: number;
  lockedUntil: string | null;
}

export async function checkAndConsumeRateLimit(
  supabase: SupabaseClient,
  scope: string,
  identifier: string,
  maxAttempts: number,
  windowSeconds: number,
  lockSeconds: number,
): Promise<RateLimitResult> {
  const hash = await sha256Hex(`${scope}:${identifier}`);
  const bucketKey = `${scope}:${hash}`;
  const now = new Date();

  const { data: existing } = await supabase
    .from('rate_limit_buckets')
    .select('attempts, window_start, locked_until')
    .eq('bucket_key', bucketKey)
    .maybeSingle();

  if (existing?.locked_until && new Date(existing.locked_until) > now) {
    return {
      allowed: false,
      remainingAttempts: 0,
      lockedUntil: existing.locked_until,
    };
  }

  const windowStart = existing?.window_start ? new Date(existing.window_start) : null;
  const windowExpired = !windowStart || now.getTime() - windowStart.getTime() > windowSeconds * 1000;
  const nextAttempts = windowExpired ? 1 : (existing?.attempts ?? 0) + 1;
  const shouldLock = nextAttempts > maxAttempts;
  const lockedUntil = shouldLock ? new Date(now.getTime() + lockSeconds * 1000).toISOString() : null;

  await supabase.from('rate_limit_buckets').upsert({
    bucket_key: bucketKey,
    scope,
    attempts: nextAttempts,
    window_start: windowExpired ? now.toISOString() : existing.window_start,
    locked_until: lockedUntil,
    updated_at: now.toISOString(),
  });

  if (shouldLock) {
    await supabase.from('security_events').insert({
      event_type: `rate_limit_exceeded_${scope}`,
      severity: 'warning',
      source: 'edge_function',
      identifier_hash: hash.slice(0, 24),
      details: { scope, attempts: nextAttempts, locked_until: lockedUntil },
    });
    return {
      allowed: false,
      remainingAttempts: 0,
      lockedUntil,
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, maxAttempts - nextAttempts),
    lockedUntil: null,
  };
}
