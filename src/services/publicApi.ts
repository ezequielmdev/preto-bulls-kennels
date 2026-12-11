import { DEFAULT_SITE_SETTINGS, isSupabaseConfigured } from '@/config/env';
import { getSupabaseClient } from '@/services/supabaseClient';
import type {
  Animal,
  AnimalCategory,
  GalleryCategory,
  GalleryItem,
  LgpdRequestType,
  Litter,
  SiteSettings,
  Testimonial,
} from '@/types/domain';
import { toSafeUserError } from '@/utils/security';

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
      litter:litters!animals_litter_id_fkey(id, name, slug)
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
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar o catálogo de animais.'));
  }

  return ((data ?? []) as Animal[]).map((animal) => ({
    ...animal,
    media: [...(animal.media ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    }),
  }));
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
      litter:litters!animals_litter_id_fkey(id, name, slug)
    `,
    )
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (error) {
    throw new Error(toSafeUserError(error, 'Não foi possível carregar os detalhes deste animal.'));
  }
  if (!data) return null;

  const animal = data as Animal;
  return {
    ...animal,
    media: [...(animal.media ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    }),
  };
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

  return ((data ?? []) as Litter[]).map((litter) => ({
    ...litter,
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
  return {
    ...litter,
    puppies: (litter.puppies ?? []).filter((p) => p.is_published),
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
