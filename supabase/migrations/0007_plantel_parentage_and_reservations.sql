-- =============================================================================
-- Migration 0007: Plantel (Padreadores/Matrizes), Parentesco (Pai x Mãe) e Reservas
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================

-- 1. Enum de status para solicitações de reserva
DO $$ BEGIN
  CREATE TYPE public.reservation_status AS ENUM (
    'nova',
    'em_contato',
    'aguardando_sinal',
    'confirmada',
    'concluida',
    'cancelada'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Campos de Plantel e Parentesco direto na tabela animals
ALTER TABLE public.animals
  ADD COLUMN IF NOT EXISTS sire_animal_id UUID REFERENCES public.animals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS dam_animal_id UUID REFERENCES public.animals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sire_name TEXT,
  ADD COLUMN IF NOT EXISTS dam_name TEXT,
  ADD COLUMN IF NOT EXISTS is_plantel BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS color_coat TEXT,
  ADD COLUMN IF NOT EXISTS weight_kg TEXT,
  ADD COLUMN IF NOT EXISTS bloodline_tag TEXT;

CREATE INDEX IF NOT EXISTS idx_animals_plantel
  ON public.animals (is_published, is_plantel, category, sex);
CREATE INDEX IF NOT EXISTS idx_animals_sire ON public.animals (sire_animal_id);
CREATE INDEX IF NOT EXISTS idx_animals_dam ON public.animals (dam_animal_id);

-- 3. Tabela privada de Reservas de Filhotes (escrita exclusiva via Edge Function)
CREATE TABLE IF NOT EXISTS public.puppy_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) BETWEEN 2 AND 120),
  customer_whatsapp TEXT NOT NULL CHECK (char_length(trim(customer_whatsapp)) BETWEEN 8 AND 40),
  customer_email TEXT CHECK (customer_email IS NULL OR char_length(trim(customer_email)) BETWEEN 5 AND 254),
  customer_city TEXT NOT NULL CHECK (char_length(trim(customer_city)) BETWEEN 2 AND 120),
  interest_type TEXT NOT NULL DEFAULT 'filhote' CHECK (interest_type IN ('filhote', 'ninhada', 'lista_espera')),
  animal_id UUID REFERENCES public.animals(id) ON DELETE SET NULL,
  animal_name TEXT,
  litter_id UUID REFERENCES public.litters(id) ON DELETE SET NULL,
  litter_name TEXT,
  preferred_sex TEXT NOT NULL DEFAULT 'indiferente' CHECK (preferred_sex IN ('macho', 'femea', 'indiferente')),
  preferred_color TEXT,
  notes TEXT,
  lgpd_acknowledged BOOLEAN NOT NULL DEFAULT true,
  status public.reservation_status NOT NULL DEFAULT 'nova',
  admin_notes TEXT,
  handled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '365 days')
);

CREATE INDEX IF NOT EXISTS idx_reservations_status_created
  ON public.puppy_reservations (status, created_at DESC);

-- 4. Triggers de updated_at e auditoria imutável em puppy_reservations
DROP TRIGGER IF EXISTS trg_puppy_reservations_updated_at ON public.puppy_reservations;
CREATE TRIGGER trg_puppy_reservations_updated_at
  BEFORE UPDATE ON public.puppy_reservations
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_puppy_reservations_audit ON public.puppy_reservations;
CREATE TRIGGER trg_puppy_reservations_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.puppy_reservations
  FOR EACH ROW
  EXECUTE FUNCTION public.record_table_audit();

-- 5. RPC LGPD para anonimização de reserva
CREATE OR REPLACE FUNCTION public.anonymize_reservation(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_administer() THEN
    RAISE EXCEPTION 'Permissão administrativa insuficiente.';
  END IF;

  UPDATE public.puppy_reservations
  SET
    customer_name = '[ANONIMIZADO LGPD]',
    customer_whatsapp = '[ANONIMIZADO]',
    customer_email = NULL,
    customer_city = '[ANONIMIZADO]',
    notes = '[DADOS ANONIMIZADOS CONFORME LGPD]',
    status = 'cancelada',
    handled_by = auth.uid()
  WHERE id = p_reservation_id;

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    actor_role,
    action,
    entity_type,
    entity_id,
    summary
  )
  SELECT
    ap.id,
    ap.email,
    ap.role,
    'LGPD_ANONYMIZE',
    'puppy_reservations',
    p_reservation_id::text,
    'Anonimização de reserva executada'
  FROM public.admin_profiles ap
  WHERE ap.id = auth.uid();
END;
$$;

-- 6. Privilégios mínimos e RLS estrito em puppy_reservations
REVOKE ALL ON TABLE public.puppy_reservations FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.puppy_reservations TO authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_reservation(UUID) TO authenticated;

ALTER TABLE public.puppy_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppy_reservations FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "puppy_reservations_select_admin" ON public.puppy_reservations;
CREATE POLICY "puppy_reservations_select_admin"
  ON public.puppy_reservations FOR SELECT
  TO authenticated
  USING (public.can_administer());

DROP POLICY IF EXISTS "puppy_reservations_update_admin" ON public.puppy_reservations;
CREATE POLICY "puppy_reservations_update_admin"
  ON public.puppy_reservations FOR UPDATE
  TO authenticated
  USING (public.can_administer())
  WITH CHECK (public.can_administer());

DROP POLICY IF EXISTS "puppy_reservations_delete_super" ON public.puppy_reservations;
CREATE POLICY "puppy_reservations_delete_super"
  ON public.puppy_reservations FOR DELETE
  TO authenticated
  USING (public.is_super_admin());
