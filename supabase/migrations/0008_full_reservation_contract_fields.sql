-- =============================================================================
-- Migration 0008: Ficha Completa de Reserva (Proprietário, Documentos Privados,
-- Filhote, Entrega e Pagamento)
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================

ALTER TABLE public.puppy_reservations
  ADD COLUMN IF NOT EXISTS customer_cpf TEXT,
  ADD COLUMN IF NOT EXISTS customer_rg TEXT,
  ADD COLUMN IF NOT EXISTS customer_birth_date DATE,
  ADD COLUMN IF NOT EXISTS customer_landline TEXT,
  ADD COLUMN IF NOT EXISTS address_street TEXT,
  ADD COLUMN IF NOT EXISTS address_neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS address_zip TEXT,
  ADD COLUMN IF NOT EXISTS address_complement TEXT,
  ADD COLUMN IF NOT EXISTS address_state TEXT,
  ADD COLUMN IF NOT EXISTS id_document_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS residence_proof_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS puppy_quantity INTEGER NOT NULL DEFAULT 1 CHECK (puppy_quantity BETWEEN 1 AND 10),
  ADD COLUMN IF NOT EXISTS puppy_breed TEXT,
  ADD COLUMN IF NOT EXISTS delivery_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT;

-- Atualiza a RPC de anonimização LGPD para limpar também todos os novos dados pessoais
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
    customer_landline = NULL,
    customer_email = NULL,
    customer_cpf = NULL,
    customer_rg = NULL,
    customer_birth_date = NULL,
    customer_city = '[ANONIMIZADO]',
    address_street = NULL,
    address_neighborhood = NULL,
    address_zip = NULL,
    address_complement = NULL,
    address_state = NULL,
    id_document_storage_path = NULL,
    residence_proof_storage_path = NULL,
    notes = '[DADOS E DOCUMENTOS ANONIMIZADOS CONFORME LGPD]',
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
    'Anonimização completa de ficha de reserva e limpeza de referências documentais'
  FROM public.admin_profiles ap
  WHERE ap.id = auth.uid();
END;
$$;
