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

const ALLOWED_INTEREST = new Set(['filhote', 'ninhada', 'lista_espera']);
const ALLOWED_SEX = new Set(['macho', 'femea', 'indiferente']);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateReservationProtocol(): string {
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
  return `PBK-RES-${y}${m}${d}-${suffix}`;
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

    // Honeypot anti-bot silencioso
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return jsonResponse({ ok: true, protocolCode: 'PBK-RES-RECEIVED' }, 200, corsHeaders);
    }

    const ip = getClientIp(req);
    const supabase = createServiceClient();

    const rate = await checkAndConsumeRateLimit(supabase, 'public_reservation', ip, 5, 900, 1800);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Muitas solicitações de reserva em pouco tempo. Aguarde antes de enviar novamente.' },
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

    const customerName = sanitizePlainText(body.customerName, 120);
    const customerWhatsapp = sanitizePlainText(body.customerWhatsapp, 40);
    const customerEmail = sanitizePlainText(body.customerEmail, 254).toLowerCase() || null;
    const customerCity = sanitizePlainText(body.customerCity, 120);
    const interestType = sanitizePlainText(body.interestType, 32) || 'filhote';
    const rawAnimalId = sanitizePlainText(body.animalId, 64);
    const rawLitterId = sanitizePlainText(body.litterId, 64);
    const preferredSex = sanitizePlainText(body.preferredSex, 20) || 'indiferente';
    const preferredColor = sanitizePlainText(body.preferredColor, 80) || null;
    const notes = sanitizePlainText(body.notes, 1500) || null;
    const lgpdAcknowledged = body.lgpdAcknowledged === true;

    if (
      customerName.length < 2 ||
      customerWhatsapp.replace(/\D/g, '').length < 8 ||
      customerCity.length < 2 ||
      !ALLOWED_INTEREST.has(interestType) ||
      !ALLOWED_SEX.has(preferredSex) ||
      !lgpdAcknowledged
    ) {
      return jsonResponse(
        { error: 'Preencha nome, WhatsApp válido, cidade/UF e confirme a ciência da Política de Privacidade.' },
        400,
        corsHeaders,
      );
    }

    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return jsonResponse({ error: 'Informe um e-mail válido ou deixe o campo em branco.' }, 400, corsHeaders);
    }

    let animalId: string | null = null;
    let animalName: string | null = null;
    if (rawAnimalId && UUID_REGEX.test(rawAnimalId)) {
      const { data: animalRow } = await supabase
        .from('animals')
        .select('id, name')
        .eq('id', rawAnimalId)
        .eq('is_published', true)
        .maybeSingle();
      if (animalRow) {
        animalId = animalRow.id;
        animalName = animalRow.name;
      }
    }

    let litterId: string | null = null;
    let litterName: string | null = null;
    if (rawLitterId && UUID_REGEX.test(rawLitterId)) {
      const { data: litterRow } = await supabase
        .from('litters')
        .select('id, name')
        .eq('id', rawLitterId)
        .eq('is_published', true)
        .maybeSingle();
      if (litterRow) {
        litterId = litterRow.id;
        litterName = litterRow.name;
      }
    }

    const { data: settings } = await supabase
      .from('public_site_settings')
      .select('lgpd_retention_contact_days')
      .eq('id', 1)
      .maybeSingle();

    const retentionDays = settings?.lgpd_retention_contact_days ?? 365;
    const expiresAt = new Date(Date.now() + retentionDays * 86_400_000).toISOString();
    const protocolCode = generateReservationProtocol();

    const { error } = await supabase.from('puppy_reservations').insert({
      protocol_code: protocolCode,
      customer_name: customerName,
      customer_whatsapp: customerWhatsapp,
      customer_email: customerEmail,
      customer_city: customerCity,
      interest_type: interestType,
      animal_id: animalId,
      animal_name: animalName,
      litter_id: litterId,
      litter_name: litterName,
      preferred_sex: preferredSex,
      preferred_color: preferredColor,
      notes,
      lgpd_acknowledged: true,
      expires_at: expiresAt,
    });

    if (error) {
      await supabase.from('security_events').insert({
        event_type: 'reservation_insert_failed',
        severity: 'warning',
        source: 'public-reservation',
        details: { code: error.code },
      });
      return jsonResponse({ error: 'Não foi possível registrar sua solicitação de reserva no momento.' }, 500, corsHeaders);
    }

    return jsonResponse(
      {
        ok: true,
        protocolCode,
        message: 'Pré-reserva registrada com sucesso! Nossa equipe entrará em contato pelo WhatsApp para confirmação.',
      },
      201,
      corsHeaders,
    );
  } catch {
    return jsonResponse({ error: 'Dados inválidos na solicitação de reserva.' }, 400, corsHeaders);
  }
});
