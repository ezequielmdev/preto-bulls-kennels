import {
  buildCorsHeaders,
  checkAndConsumeRateLimit,
  createServiceClient,
  getClientIp,
  isOriginAllowed,
  jsonResponse,
  sanitizePlainText,
  sha256Hex,
} from '../_shared/security.ts';

/**
 * Edge Function auth-guard:
 * Proteção server-side contra força bruta e credential stuffing no login administrativo.
 * - action = "check": verifica se IP ou e-mail (hash) está sob bloqueio temporário antes do login.
 * - action = "record_failure": registra tentativa falha e aciona bloqueio temporário + alerta de segurança.
 * - action = "clear": limpa o contador do bucket após autenticação bem-sucedida (requer JWT válido).
 */
Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido.' }, 405, corsHeaders);
  }
  if (!isOriginAllowed(req)) {
    return jsonResponse({ error: 'Origem não autorizada.' }, 403, corsHeaders);
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = sanitizePlainText(body.action, 32);
    const email = sanitizePlainText(body.email, 254).toLowerCase();
    const ip = getClientIp(req);
    const supabase = createServiceClient();

    const identifier = `${ip}:${email || 'anon'}`;
    const ipHash = await sha256Hex(`login:${identifier}`);
    const bucketKey = `login:${ipHash}`;

    if (action === 'check') {
      const { data: existing } = await supabase
        .from('rate_limit_buckets')
        .select('locked_until')
        .eq('bucket_key', bucketKey)
        .maybeSingle();

      if (existing?.locked_until && new Date(existing.locked_until) > new Date()) {
        return jsonResponse(
          {
            allowed: false,
            lockedUntil: existing.locked_until,
            error: 'Acesso temporariamente bloqueado por excesso de tentativas. Aguarde antes de tentar novamente.',
          },
          429,
          corsHeaders,
        );
      }

      return jsonResponse({ allowed: true }, 200, corsHeaders);
    }

    if (action === 'record_failure') {
      // Máximo de 5 falhas em 15 minutos -> bloqueio de 15 minutos
      const rate = await checkAndConsumeRateLimit(supabase, 'login', identifier, 5, 900, 900);

      await supabase.from('security_events').insert({
        event_type: rate.allowed ? 'admin_login_failed' : 'admin_login_locked',
        severity: rate.allowed ? 'warning' : 'high',
        source: 'auth-guard',
        identifier_hash: ipHash.slice(0, 24),
        details: {
          locked: !rate.allowed,
          locked_until: rate.lockedUntil,
        },
      });

      return jsonResponse(
        {
          allowed: rate.allowed,
          lockedUntil: rate.lockedUntil,
        },
        rate.allowed ? 200 : 429,
        corsHeaders,
      );
    }

    if (action === 'clear') {
      const authHeader = req.headers.get('authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return jsonResponse({ error: 'Não autorizado.' }, 401, corsHeaders);
      }
      const token = authHeader.slice(7);
      const { data: userData } = await supabase.auth.getUser(token);
      if (!userData?.user) {
        return jsonResponse({ error: 'Sessão inválida.' }, 401, corsHeaders);
      }

      await supabase.from('rate_limit_buckets').delete().eq('bucket_key', bucketKey);
      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Ação inválida.' }, 400, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Falha ao processar verificação de autenticação.' }, 400, corsHeaders);
  }
});
