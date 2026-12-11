import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SITE_SETTINGS, isSupabaseConfigured } from '@/config/env';
import { getSupabaseClient } from '@/services/supabaseClient';
import type {
  Animal,
  AnimalCategory,
  AnimalMedia,
  AnimalParentSummary,
  GalleryCategory,
  GalleryItem,
  LgpdRequestType,
  Litter,
  PreferredSex,
  ReservationInterestType,
  SiteSettings,
  Testimonial,
} from '@/types/domain';
import { toSafeUserError } from '@/utils/security';

function sortAnimalMedia(media?: AnimalMedia[]): AnimalMedia[] {
  return [...(media ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
}

function getPrimaryImageUrl(media?: AnimalMedia[]): string | null {
  const sorted = sortAnimalMedia(media);
  const img = sorted.find((m) => m.media_type === 'image');
  return img?.public_url ?? null;
}

/**
 * Resolve resumos fotográficos de Pai (Padreador) e Mãe (Matriz) em lote,
 * usando vínculo direto no animal OU herdando da ninhada associada.
 */
async function fetchParentMap(
  supabase: SupabaseClient,
  parentIds: string[],
): Promise<Map<string, AnimalParentSummary>> {
  const uniqueIds = Array.from(new Set(parentIds.filter(Boolean)));
  const map = new Map<string, AnimalParentSummary>();
  if (uniqueIds.length === 0) return map;

  const { data } = await supabase
    .from('animals')
    .select('id, name, slug, sex, color_coat, bloodline_tag, media:animal_media(public_url, is_primary, sort_order, media_type)')
    .in('id', uniqueIds)
    .eq('is_published', true);

  for (const row of (data ?? []) as Array<Animal & { media?: AnimalMedia[] }>) {
    map.set(row.id, {
      id: row.id,
      name: row.name,
      slug: row.slug,
      sex: row.sex,
      color_coat: row.color_coat ?? null,
      bloodline_tag: row.bloodline_tag ?? null,
      primary_image_url: getPrimaryImageUrl(row.media),
    });
  }
  return map;
}

async function hydrateAnimalsWithParents(supabase: SupabaseClient, animals: Animal[]): Promise<Animal[]> {
  const parentIds: string[] = [];
  for (const a of animals) {
    const sireId = a.sire_animal_id ?? a.litter?.sire_animal_id ?? null;
    const damId = a.dam_animal_id ?? a.litter?.dam_animal_id ?? null;
    if (sireId) parentIds.push(sireId);
    if (damId) parentIds.push(damId);
  }

  const parentMap = await fetchParentMap(supabase, parentIds);

  return animals.map((animal) => {
    const sireId = animal.sire_animal_id ?? animal.litter?.sire_animal_id ?? null;
    const damId = animal.dam_animal_id ?? animal.litter?.dam_animal_id ?? null;
    return {
      ...animal,
      media: sortAnimalMedia(animal.media),
      sire: sireId ? (parentMap.get(sireId) ?? null) : null,
      dam: damId ? (parentMap.get(damId) ?? null) : null,
      sire_name: animal.sire_name ?? animal.litter?.sire_name ?? null,
      dam_name: animal.dam_name ?? animal.litter?.dam_name ?? null,
    };
  });
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const supabase = getSupabaseClient();
  if (!supabase) return DEFAULT_SITE_SETTINGS;

  const { data, error } = await supabase
    .from('public_site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_SITE_SETTINGS;
  }
  return data as SiteSettings;
}

export async function fetchPublishedAnimals(options?: {
  category?: AnimalCategory;
  featuredOnly?: boolean;
  plantelOnly?: boolean;
  limit?: number;
}): Promise<Animal[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('animals')
    .select(
      `
      *,
      media:animal_media(*),
      litter:litters!animals_litter_id_fkey(id, name, slug, sire_animal_id, dam_animal_id, sire_name, dam_name)
    `,
    )
    .eq('is_published', true)
    .order('is_featured', { ascending: false })
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (options?.category) {
    query = query.eq('category', options.category);
  }
  if (options?.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (options?.plantelOnly) {
    query = query.eq('category', 'adulto');
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar o catálogo de animais.'));
  }

  const rows = (data ?? []) as Animal[];
  // Se plantelOnly for pedido e existirem adultos explicitamente marcados como is_plantel, prioriza-os;
  // caso contrário exibe todos os adultos publicados para que o plantel nunca apareça vazio indevidamente.
  const filteredRows =
    options?.plantelOnly && rows.some((r) => r.is_plantel === true)
      ? rows.filter((r) => r.is_plantel === true)
      : rows;

  return hydrateAnimalsWithParents(supabase, filteredRows);
}

export async function fetchPublishedAnimalBySlug(slug: string): Promise<Animal | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('animals')
    .select(
      `
      *,
      media:animal_media(*),
      litter:litters!animals_litter_id_fkey(id, name, slug, sire_animal_id, dam_animal_id, sire_name, dam_name)
    `,
    )
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar os detalhes deste animal.'));
  }
  if (!data) return null;

  const [hydrated] = await hydrateAnimalsWithParents(supabase, [data as Animal]);
  return hydrated ?? null;
}

export async function fetchOffspringByParentId(parentId: string): Promise<Animal[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('animals')
    .select(
      `
      *,
      media:animal_media(*),
      litter:litters!animals_litter_id_fkey(id, name, slug, sire_animal_id, dam_animal_id, sire_name, dam_name)
    `,
    )
    .eq('is_published', true)
    .or(`sire_animal_id.eq.${parentId},dam_animal_id.eq.${parentId}`)
    .order('created_at', { ascending: false });

  if (!data || data.length === 0) return [];
  return hydrateAnimalsWithParents(supabase, data as Animal[]);
}

export async function fetchPublishedLitters(limit?: number): Promise<Litter[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('litters')
    .select(
      `
      *,
      media:litter_media(*),
      puppies:animals!animals_litter_id_fkey(
        id, name, slug, category, sex, birth_date, availability, price_cents, show_price, is_published,
        media:animal_media(id, public_url, is_primary, sort_order, alt_text, media_type)
      )
    `,
    )
    .eq('is_published', true)
    .order('is_featured', { ascending: false })
    .order('birth_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar as ninhadas.'));
  }

  const litters = (data ?? []) as Litter[];
  const parentIds = litters.flatMap((l) => [l.sire_animal_id ?? '', l.dam_animal_id ?? '']);
  const parentMap = await fetchParentMap(supabase, parentIds);

  return litters.map((litter) => ({
    ...litter,
    sire: litter.sire_animal_id ? (parentMap.get(litter.sire_animal_id) ?? null) : null,
    dam: litter.dam_animal_id ? (parentMap.get(litter.dam_animal_id) ?? null) : null,
    puppies: (litter.puppies ?? []).filter((p) => p.is_published),
  }));
}

export async function fetchPublishedLitterBySlug(slug: string): Promise<Litter | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('litters')
    .select(
      `
      *,
      media:litter_media(*),
      puppies:animals!animals_litter_id_fkey(
        *,
        media:animal_media(*)
      )
    `,
    )
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar a ninhada.'));
  }
  if (!data) return null;

  const litter = data as Litter;
  const parentMap = await fetchParentMap(
    supabase,
    [litter.sire_animal_id ?? '', litter.dam_animal_id ?? ''],
  );

  const sire = litter.sire_animal_id ? (parentMap.get(litter.sire_animal_id) ?? null) : null;
  const dam = litter.dam_animal_id ? (parentMap.get(litter.dam_animal_id) ?? null) : null;

  return {
    ...litter,
    sire,
    dam,
    puppies: (litter.puppies ?? [])
      .filter((p) => p.is_published)
      .map((p) => ({
        ...p,
        media: sortAnimalMedia(p.media),
        sire,
        dam,
        sire_name: p.sire_name ?? litter.sire_name ?? null,
        dam_name: p.dam_name ?? litter.dam_name ?? null,
      })),
  };
}

export async function fetchPublishedGallery(category?: GalleryCategory, limit?: number): Promise<GalleryItem[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('gallery_items')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }
  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar a galeria.'));
  }
  return (data ?? []) as GalleryItem[];
}

export async function fetchPublishedTestimonials(limit?: number): Promise<Testimonial[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from('testimonials')
    .select('*')
    .eq('is_published', true)
    .eq('has_publication_consent', true)
    .order('created_at', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar os depoimentos.'));
  }
  return (data ?? []) as Testimonial[];
}

export async function submitContactMessage(payload: {
  senderName: string;
  contactChannel: string;
  subject: string;
  message: string;
  animalSlug?: string;
  lgpdAcknowledged: boolean;
  turnstileToken?: string;
  website?: string;
}): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'O envio pelo formulário requer a configuração do Supabase. Enquanto isso, utilize o atendimento direto pelo WhatsApp (51) 98186-7645.',
    );
  }

  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase.functions.invoke('public-contact', {
    body: payload,
  });

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível enviar sua mensagem. Tente pelo WhatsApp.'));
  }
  if (data?.error) {
    throw new Error(String(data.error));
  }
  return {
    ok: true,
    message: data?.message ?? 'Mensagem enviada com sucesso!',
  };
}

export async function submitReservationRequest(payload: {
  customerName: string;
  customerEmail: string;
  customerCpf: string;
  customerRg: string;
  customerBirthDate: string;
  customerWhatsapp: string;
  customerLandline?: string;
  addressStreet: string;
  addressNeighborhood: string;
  addressZip: string;
  addressComplement?: string;
  customerCity: string;
  addressState: string;
  idDocumentFile: File;
  residenceProofFile: File;
  interestType: ReservationInterestType;
  animalId?: string;
  litterId?: string;
  puppyQuantity: number;
  animalName: string;
  puppyBreed: string;
  preferredSex: PreferredSex;
  preferredColor: string;
  deliveryMethod: string;
  paymentMethod: string;
  notes?: string;
  lgpdAcknowledged: boolean;
  turnstileToken?: string;
  website?: string;
}): Promise<{ ok: boolean; protocolCode: string; message: string }> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'O envio da ficha de reserva requer a configuração do Supabase. Você pode reservar diretamente pelo WhatsApp (51) 98186-7645.',
    );
  }

  const formData = new FormData();
  formData.append('customerName', payload.customerName);
  formData.append('customerEmail', payload.customerEmail);
  formData.append('customerCpf', payload.customerCpf);
  formData.append('customerRg', payload.customerRg);
  formData.append('customerBirthDate', payload.customerBirthDate);
  formData.append('customerWhatsapp', payload.customerWhatsapp);
  if (payload.customerLandline) formData.append('customerLandline', payload.customerLandline);
  formData.append('addressStreet', payload.addressStreet);
  formData.append('addressNeighborhood', payload.addressNeighborhood);
  formData.append('addressZip', payload.addressZip);
  if (payload.addressComplement) formData.append('addressComplement', payload.addressComplement);
  formData.append('customerCity', payload.customerCity);
  formData.append('addressState', payload.addressState);
  formData.append('idDocumentFile', payload.idDocumentFile);
  formData.append('residenceProofFile', payload.residenceProofFile);
  formData.append('interestType', payload.interestType);
  if (payload.animalId) formData.append('animalId', payload.animalId);
  if (payload.litterId) formData.append('litterId', payload.litterId);
  formData.append('puppyQuantity', String(payload.puppyQuantity));
  formData.append('animalName', payload.animalName);
  formData.append('puppyBreed', payload.puppyBreed);
  formData.append('preferredSex', payload.preferredSex);
  formData.append('preferredColor', payload.preferredColor);
  formData.append('deliveryMethod', payload.deliveryMethod);
  formData.append('paymentMethod', payload.paymentMethod);
  if (payload.notes) formData.append('notes', payload.notes);
  formData.append('lgpdAcknowledged', String(payload.lgpdAcknowledged));
  if (payload.turnstileToken) formData.append('turnstileToken', payload.turnstileToken);
  if (payload.website) formData.append('website', payload.website);

  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase.functions.invoke('public-reservation', {
    body: formData,
  });

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível registrar sua reserva. Tente pelo WhatsApp.'));
  }
  if (data?.error) {
    throw new Error(String(data.error));
  }
  return {
    ok: true,
    protocolCode: String(data?.protocolCode ?? 'REGISTRADA'),
    message: String(
      data?.message ??
        'Reserva registrada com sucesso! Nossa equipe entrará em contato pelo WhatsApp.',
    ),
  };
}

export async function submitLgpdRequest(payload: {
  requesterName: string;
  requesterEmail: string;
  requestType: LgpdRequestType;
  details: string;
  turnstileToken?: string;
  company?: string;
}): Promise<{ ok: boolean; protocolCode: string; message: string }> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'O portal automatizado LGPD requer a configuração do Supabase. Entre em contato pelo canal do controlador informado na Política de Privacidade.',
    );
  }

  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase.functions.invoke('lgpd-request', {
    body: payload,
  });

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível registrar sua solicitação LGPD.'));
  }
  if (data?.error) {
    throw new Error(String(data.error));
  }
  return {
    ok: true,
    protocolCode: String(data?.protocolCode ?? 'REGISTRADO'),
    message: String(data?.message ?? 'Solicitação registrada com sucesso.'),
  };
}
