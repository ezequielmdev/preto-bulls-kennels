-- =============================================================================
-- Migration 0002: Core Tables (Privacy by Design & Least Privilege)
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================

-- 1. Administrative user profiles (1:1 with auth.users; NO public signup)
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 5 AND 254),
  role public.admin_role NOT NULL DEFAULT 'editor',
  is_active BOOLEAN NOT NULL DEFAULT true,
  mfa_enforced BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Public Institutional Settings (strictly public fields — singleton row id=1)
CREATE TABLE IF NOT EXISTS public.public_site_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'PRETO BULLS KENNELS',
  subtitle TEXT NOT NULL DEFAULT 'Excelência, dedicação e criação responsável',
  location_label TEXT NOT NULL DEFAULT 'Porto Alegre – RS',
  instagram_handle TEXT NOT NULL DEFAULT '@pretobullkennel',
  whatsapp_number TEXT NOT NULL DEFAULT '5551981867645',
  logo_url TEXT,
  logo_storage_path TEXT,
  hero_image_url TEXT,
  hero_image_storage_path TEXT,
  about_title TEXT NOT NULL DEFAULT 'Criação Responsável em Porto Alegre – RS',
  about_text TEXT NOT NULL DEFAULT 'A PRETO BULLS KENNELS dedica-se à criação responsável de cães Pit Monster em Porto Alegre – RS, priorizando bem-estar animal, transparência no atendimento e acompanhamento dedicado aos tutores.',
  seo_description TEXT NOT NULL DEFAULT 'PRETO BULLS KENNELS — Excelência, dedicação e criação responsável de cães Pit Monster em Porto Alegre – RS.',
  canonical_url TEXT,
  -- Campos editáveis do Controlador LGPD (NUNCA inventar dados reais)
  lgpd_controller_name TEXT,
  lgpd_controller_document TEXT,
  lgpd_controller_address TEXT,
  lgpd_dpo_name TEXT,
  lgpd_dpo_email TEXT,
  lgpd_retention_contact_days INTEGER NOT NULL DEFAULT 365 CHECK (lgpd_retention_contact_days BETWEEN 30 AND 3650),
  lgpd_retention_audit_days INTEGER NOT NULL DEFAULT 1095 CHECK (lgpd_retention_audit_days BETWEEN 180 AND 3650),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

INSERT INTO public.public_site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 3. Litters (Ninhadas)
CREATE TABLE IF NOT EXISTS public.litters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 140),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  birth_date DATE,
  sire_name TEXT,
  dam_name TEXT,
  sire_animal_id UUID, -- FK adicionada após criação da tabela animals
  dam_animal_id UUID,
  description TEXT,
  cover_image_url TEXT,
  cover_storage_path TEXT,
  status public.litter_status NOT NULL DEFAULT 'em_andamento',
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Animals (Filhotes e Cães Adultos)
CREATE TABLE IF NOT EXISTS public.animals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category public.animal_category NOT NULL,
  sex public.animal_sex NOT NULL,
  birth_date DATE NOT NULL CHECK (birth_date <= CURRENT_DATE AND birth_date >= DATE '2000-01-01'),
  litter_id UUID REFERENCES public.litters(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  lineage_info TEXT,
  pedigree_documented BOOLEAN NOT NULL DEFAULT false,
  pedigree_info TEXT,
  vaccination_confirmed BOOLEAN NOT NULL DEFAULT false,
  vaccination_info TEXT,
  veterinary_confirmed BOOLEAN NOT NULL DEFAULT false,
  veterinary_info TEXT,
  availability public.animal_availability NOT NULL DEFAULT 'disponivel',
  price_cents INTEGER CHECK (price_cents IS NULL OR price_cents >= 0),
  show_price BOOLEAN NOT NULL DEFAULT false,
  video_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add self-referencing parent FKs to litters now that animals exists
ALTER TABLE public.litters
  DROP CONSTRAINT IF EXISTS litters_sire_animal_id_fkey,
  DROP CONSTRAINT IF EXISTS litters_dam_animal_id_fkey;

ALTER TABLE public.litters
  ADD CONSTRAINT litters_sire_animal_id_fkey
    FOREIGN KEY (sire_animal_id) REFERENCES public.animals(id) ON DELETE SET NULL,
  ADD CONSTRAINT litters_dam_animal_id_fkey
    FOREIGN KEY (dam_animal_id) REFERENCES public.animals(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_animals_published_category ON public.animals (is_published, category, availability);
CREATE INDEX IF NOT EXISTS idx_animals_featured ON public.animals (is_published, is_featured) WHERE is_published = true AND is_featured = true;
CREATE INDEX IF NOT EXISTS idx_animals_litter ON public.animals (litter_id);

-- 5. Animal Media (Photos & Optional Videos)
CREATE TABLE IF NOT EXISTS public.animal_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id UUID NOT NULL REFERENCES public.animals(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 15728640),
  alt_text TEXT NOT NULL DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_animal_media_animal ON public.animal_media (animal_id, sort_order);

-- 6. Litter Photos (Galeria adicional da ninhada)
CREATE TABLE IF NOT EXISTS public.litter_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  litter_id UUID NOT NULL REFERENCES public.litters(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 15728640),
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Kennel Gallery (Filhotes, Adultos, Matrizes, Padreadores, Ninhadas, Estrutura, Eventos)
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.gallery_category NOT NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  caption TEXT,
  alt_text TEXT NOT NULL CHECK (char_length(trim(alt_text)) BETWEEN 2 AND 240),
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 15728640),
  is_published BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_category_pub ON public.gallery_items (is_published, category, sort_order);

-- 8. Real Client Testimonials (exige registro de autorização de publicação)
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL CHECK (char_length(trim(client_name)) BETWEEN 2 AND 100),
  client_city TEXT,
  animal_reference TEXT,
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 10 AND 1200),
  photo_url TEXT,
  photo_storage_path TEXT,
  has_publication_consent BOOLEAN NOT NULL DEFAULT false,
  consent_recorded_at TIMESTAMPTZ,
  consent_notes TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT testimonials_publish_requires_consent CHECK (
    (is_published = false) OR (has_publication_consent = true)
  )
);

-- 9. Contact Messages (PRIVADA — escrita exclusiva via Edge Function validada)
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL CHECK (char_length(trim(sender_name)) BETWEEN 2 AND 120),
  contact_channel TEXT NOT NULL CHECK (char_length(trim(contact_channel)) BETWEEN 5 AND 160),
  subject TEXT NOT NULL DEFAULT 'Contato Geral' CHECK (char_length(trim(subject)) BETWEEN 2 AND 140),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 2000),
  animal_slug TEXT,
  lgpd_acknowledged BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'novo' CHECK (status IN ('novo', 'em_atendimento', 'arquivado', 'anonimizado')),
  handled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '365 days')
);

-- 10. LGPD Data Subject Requests (PRIVADA — escrita via Edge Function validada)
CREATE TABLE IF NOT EXISTS public.lgpd_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_code TEXT NOT NULL UNIQUE,
  requester_name TEXT NOT NULL CHECK (char_length(trim(requester_name)) BETWEEN 2 AND 120),
  requester_email TEXT NOT NULL CHECK (char_length(trim(requester_email)) BETWEEN 5 AND 254),
  request_type public.lgpd_request_type NOT NULL,
  details TEXT NOT NULL CHECK (char_length(trim(details)) BETWEEN 10 AND 2000),
  status public.lgpd_request_status NOT NULL DEFAULT 'pendente',
  identity_verified BOOLEAN NOT NULL DEFAULT false,
  admin_response TEXT,
  handled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Immutable Administrative Audit Logs (APPEND-ONLY)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role public.admin_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  changed_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);

-- 12. Security Monitoring & Alerts (PRIVADA)
CREATE TABLE IF NOT EXISTS public.security_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type TEXT NOT NULL,
  severity public.security_severity NOT NULL DEFAULT 'info',
  source TEXT NOT NULL DEFAULT 'backend',
  identifier_hash TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_events_recent ON public.security_events (created_at DESC, severity);

-- 13. Server-side Rate Limiting & Brute-Force Guard (service_role only)
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
