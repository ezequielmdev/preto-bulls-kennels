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

    // Honeypot anti-bot silencioso
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return jsonResponse({ ok: true, message: 'Mensagem recebida.' }, 200, corsHeaders);
    }

    const ip = getClientIp(req);
    const supabase = createServiceClient();

    const rate = await checkAndConsumeRateLimit(supabase, 'public_contact', ip, 5, 900, 1800);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Muitas solicitações em pouco tempo. Tente novamente mais tarde.' },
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

    const senderName = sanitizePlainText(body.senderName, 120);
    const contactChannel = sanitizePlainText(body.contactChannel, 160);
    const subject = sanitizePlainText(body.subject, 140) || 'Contato Geral';
    const message = sanitizePlainText(body.message, 2000);
    const animalSlug = sanitizePlainText(body.animalSlug, 120) || null;
    const lgpdAcknowledged = body.lgpdAcknowledged === true;

    if (senderName.length < 2 || contactChannel.length < 5 || message.length < 5 || !lgpdAcknowledged) {
      return jsonResponse(
        { error: 'Preencha todos os campos obrigatórios e confirme a ciência da Política de Privacidade.' },
        400,
        corsHeaders,
      );
    }

    const { data: settings } = await supabase
      .from('public_site_settings')
      .select('lgpd_retention_contact_days')
      .eq('id', 1)
      .maybeSingle();

    const retentionDays = settings?.lgpd_retention_contact_days ?? 365;
    const expiresAt = new Date(Date.now() + retentionDays * 86_400_000).toISOString();

    const { error } = await supabase.from('contact_messages').insert({
      sender_name: senderName,
      contact_channel: contactChannel,
      subject,
      message,
      animal_slug: animalSlug,
      lgpd_acknowledged: true,
      expires_at: expiresAt,
    });

    if (error) {
      await supabase.from('security_events').insert({
        event_type: 'contact_insert_failed',
        severity: 'warning',
        source: 'public-contact',
        details: { code: error.code },
      });
      return jsonResponse({ error: 'Não foi possível registrar sua mensagem no momento.' }, 500, corsHeaders);
    }

    return jsonResponse(
      { ok: true, message: 'Mensagem enviada com sucesso. Nossa equipe retornará em breve.' },
      201,
      corsHeaders,
    );
  } catch {
    return jsonResponse({ error: 'Dados inválidos na solicitação.' }, 400, corsHeaders);
  }
});
