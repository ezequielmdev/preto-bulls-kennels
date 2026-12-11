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
const MAX_DOC_BYTES = 8 * 1024 * 1024; // 8 MB por documento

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

function detectDocumentMagicBytes(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 12) return null;
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { mime: 'application/pdf', ext: 'pdf' };
  }
  return null;
}

async function uploadPrivateDocument(
  supabase: ReturnType<typeof createServiceClient>,
  file: File,
  kind: 'id' | 'residence',
): Promise<string> {
  if (file.size <= 0 || file.size > MAX_DOC_BYTES) {
    throw new Error('Cada documento deve ter no máximo 8 MB.');
  }
  const buffer = new Uint8Array(await file.arrayBuffer());
  const sig = detectDocumentMagicBytes(buffer);
  if (!sig) {
    throw new Error('Documento inválido. Envie apenas imagem (JPG, PNG, WebP) ou PDF válido.');
  }
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const path = `reservations/${ym}/${kind}-${crypto.randomUUID()}.${sig.ext}`;

  const { error } = await supabase.storage.from('private-documents').upload(path, buffer, {
    contentType: sig.mime,
    upsert: false,
  });

  if (error) {
    throw new Error('Falha ao armazenar documento com segurança.');
  }
  return path;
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
  if (contentLength > 20_000_000) {
    return jsonResponse({ error: 'Arquivos excedem o limite total permitido (20 MB).' }, 413, corsHeaders);
  }

  const uploadedPaths: string[] = [];

  try {
    const contentType = req.headers.get('content-type') ?? '';
    const fields: Record<string, string> = {};
    let idDocumentFile: File | null = null;
    let residenceProofFile: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') {
          fields[key] = value;
        } else if (value instanceof File && value.size > 0) {
          if (key === 'idDocumentFile') idDocumentFile = value;
          if (key === 'residenceProofFile') residenceProofFile = value;
        }
      }
    } else {
      const body = (await req.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(body)) {
        if (typeof v === 'string') fields[k] = v;
        else if (typeof v === 'boolean' || typeof v === 'number') fields[k] = String(v);
      }
    }

    // Honeypot anti-bot silencioso
    if (fields.website && fields.website.trim().length > 0) {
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

    const captchaValid = await verifyTurnstileToken(fields.turnstileToken || undefined, ip);
    if (!captchaValid) {
      return jsonResponse({ error: 'Falha na verificação anti-robô.' }, 400, corsHeaders);
    }

    // Dados do proprietário
    const customerName = sanitizePlainText(fields.customerName, 120);
    const customerEmail = sanitizePlainText(fields.customerEmail, 254).toLowerCase();
    const customerCpf = sanitizePlainText(fields.customerCpf, 20);
    const customerRg = sanitizePlainText(fields.customerRg, 30);
    const customerBirthDate = sanitizePlainText(fields.customerBirthDate, 16);
    const customerWhatsapp = sanitizePlainText(fields.customerWhatsapp, 40);
    const customerLandline = sanitizePlainText(fields.customerLandline, 40) || null;
    const addressStreet = sanitizePlainText(fields.addressStreet, 180);
    const addressNeighborhood = sanitizePlainText(fields.addressNeighborhood, 120);
    const addressZip = sanitizePlainText(fields.addressZip, 20);
    const addressComplement = sanitizePlainText(fields.addressComplement, 120) || null;
    const customerCity = sanitizePlainText(fields.customerCity, 120);
    const addressState = sanitizePlainText(fields.addressState, 40);

    // Dados do filhote e pagamento
    const interestType = sanitizePlainText(fields.interestType, 32) || 'filhote';
    const rawAnimalId = sanitizePlainText(fields.animalId, 64);
    const rawLitterId = sanitizePlainText(fields.litterId, 64);
    const puppyQuantity = Math.max(1, Math.min(10, Number(fields.puppyQuantity || '1') || 1));
    const puppyNameInput = sanitizePlainText(fields.animalName, 120);
    const puppyBreed = sanitizePlainText(fields.puppyBreed, 80);
    const preferredSex = sanitizePlainText(fields.preferredSex, 20) || 'indiferente';
    const preferredColor = sanitizePlainText(fields.preferredColor, 80);
    const deliveryMethod = sanitizePlainText(fields.deliveryMethod, 120);
    const paymentMethod = sanitizePlainText(fields.paymentMethod, 120);
    const notes = sanitizePlainText(fields.notes, 1500) || null;
    const lgpdAcknowledged = fields.lgpdAcknowledged === 'true';

    const cpfDigits = customerCpf.replace(/\D/g, '');
    const waDigits = customerWhatsapp.replace(/\D/g, '');
    const zipDigits = addressZip.replace(/\D/g, '');

    if (
      customerName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
      cpfDigits.length !== 11 ||
      customerRg.length < 4 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(customerBirthDate) ||
      waDigits.length < 10 ||
      addressStreet.length < 3 ||
      addressNeighborhood.length < 2 ||
      zipDigits.length < 8 ||
      customerCity.length < 2 ||
      addressState.length < 2 ||
      puppyNameInput.length < 2 ||
      puppyBreed.length < 2 ||
      !ALLOWED_SEX.has(preferredSex) ||
      preferredColor.length < 2 ||
      deliveryMethod.length < 2 ||
      paymentMethod.length < 2 ||
      !ALLOWED_INTEREST.has(interestType) ||
      !lgpdAcknowledged
    ) {
      return jsonResponse(
        { error: 'Verifique todos os campos obrigatórios da ficha de reserva e a ciência da LGPD.' },
        400,
        corsHeaders,
      );
    }

    if (!idDocumentFile || !residenceProofFile) {
      return jsonResponse(
        { error: 'Envie a foto do RG/CPF/CNH e a foto do Comprovante de Residência (JPG, PNG, WebP ou PDF).' },
        400,
        corsHeaders,
      );
    }

    // Upload seguro dos documentos no bucket PRIVADO (private-documents)
    const idDocPath = await uploadPrivateDocument(supabase, idDocumentFile, 'id');
    uploadedPaths.push(idDocPath);

    const resProofPath = await uploadPrivateDocument(supabase, residenceProofFile, 'residence');
    uploadedPaths.push(resProofPath);

    let animalId: string | null = null;
    let animalName: string | null = puppyNameInput;
    if (rawAnimalId && UUID_REGEX.test(rawAnimalId)) {
      const { data: animalRow } = await supabase
        .from('animals')
        .select('id, name')
        .eq('id', rawAnimalId)
        .eq('is_published', true)
        .maybeSingle();
      if (animalRow) {
        animalId = animalRow.id;
        animalName = puppyNameInput || animalRow.name;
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
      customer_landline: customerLandline,
      customer_email: customerEmail,
      customer_cpf: customerCpf,
      customer_rg: customerRg,
      customer_birth_date: customerBirthDate,
      address_street: addressStreet,
      address_neighborhood: addressNeighborhood,
      address_zip: addressZip,
      address_complement: addressComplement,
      customer_city: customerCity,
      address_state: addressState,
      id_document_storage_path: idDocPath,
      residence_proof_storage_path: resProofPath,
      interest_type: interestType,
      animal_id: animalId,
      animal_name: animalName,
      litter_id: litterId,
      litter_name: litterName,
      puppy_quantity: puppyQuantity,
      puppy_breed: puppyBreed,
      preferred_sex: preferredSex,
      preferred_color: preferredColor,
      delivery_method: deliveryMethod,
      payment_method: paymentMethod,
      notes,
      lgpd_acknowledged: true,
      expires_at: expiresAt,
    });

    if (error) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from('private-documents').remove(uploadedPaths);
      }
      await supabase.from('security_events').insert({
        event_type: 'reservation_insert_failed',
        severity: 'warning',
        source: 'public-reservation',
        details: { code: error.code },
      });
      return jsonResponse({ error: 'Não foi possível registrar sua reserva no momento.' }, 500, corsHeaders);
    }

    return jsonResponse(
      {
        ok: true,
        protocolCode,
        message: 'Reserva registrada com sucesso! Nossa equipe entrará em contato pelo WhatsApp.',
      },
      201,
      corsHeaders,
    );
  } catch (err) {
    if (uploadedPaths.length > 0) {
      try {
        const supabase = createServiceClient();
        await supabase.storage.from('private-documents').remove(uploadedPaths);
      } catch {
        // noop
      }
    }
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Dados inválidos na solicitação de reserva.' },
      400,
      corsHeaders,
    );
  }
});
