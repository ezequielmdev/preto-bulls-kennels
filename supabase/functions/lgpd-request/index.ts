import {
  buildCorsHeaders,
  checkAndConsumeRateLimit,
  createServiceClient,
  getClientIp,
  isOriginAllowed,
  jsonResponse,
  sanitizePlainText,
  verifyTurnstileToken,
} from '../_shared/security.ts';

const ALLOWED_TYPES = new Set([
  'confirmacao_tratamento',
  'acesso_dados',
  'correcao_dados',
  'anonimizacao_bloqueio_eliminacao',
  'eliminacao_consentimento',
  'informacao_compartilhamento',
  'revogacao_consentimento',
  'outro',
]);

function generateProtocolCode(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const randomBytes = new Uint8Array(3);
  crypto.getRandomValues(randomBytes);
  const suffix = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `PBK-LGPD-${y}${m}${d}-${suffix}`;
}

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

  const contentLength = Number(req.headers.get('content-length') ?? '0');
  if (contentLength > 16_384) {
    return jsonResponse({ error: 'Requisição excede o tamanho máximo permitido.' }, 413, corsHeaders);
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    // Honeypot anti-spam
    if (typeof body.company === 'string' && body.company.trim().length > 0) {
      return jsonResponse({ ok: true, protocolCode: 'PBK-LGPD-RECEIVED' }, 200, corsHeaders);
    }

    const ip = getClientIp(req);
    const supabase = createServiceClient();

    const rate = await checkAndConsumeRateLimit(supabase, 'lgpd_request', ip, 4, 1800, 3600);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Limite de solicitações atingido temporariamente. Aguarde antes de enviar novamente.' },
        429,
        corsHeaders,
      );
    }

    const captchaValid = await verifyTurnstileToken(
      typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined,
      ip,
    );
    if (!captchaValid) {
      return jsonResponse({ error: 'Falha na verificação anti-robô.' }, 400, corsHeaders);
    }

    const requesterName = sanitizePlainText(body.requesterName, 120);
    const requesterEmail = sanitizePlainText(body.requesterEmail, 254).toLowerCase();
    const requestType = sanitizePlainText(body.requestType, 60);
    const details = sanitizePlainText(body.details, 2000);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      requesterName.length < 2 ||
      !emailRegex.test(requesterEmail) ||
      !ALLOWED_TYPES.has(requestType) ||
      details.length < 10
    ) {
      return jsonResponse(
        { error: 'Verifique os campos obrigatórios da solicitação de privacidade.' },
        400,
        corsHeaders,
      );
    }

    const protocolCode = generateProtocolCode();

    const { error } = await supabase.from('lgpd_requests').insert({
      protocol_code: protocolCode,
      requester_name: requesterName,
      requester_email: requesterEmail,
      request_type: requestType,
      details,
    });

    if (error) {
      return jsonResponse({ error: 'Não foi possível registrar sua solicitação no momento.' }, 500, corsHeaders);
    }

    return jsonResponse(
      {
        ok: true,
        protocolCode,
        message: 'Solicitação LGPD registrada. Guarde seu protocolo para acompanhamento.',
      },
      201,
      corsHeaders,
    );
  } catch {
    return jsonResponse({ error: 'Dados inválidos na solicitação.' }, 400, corsHeaders);
  }
});
