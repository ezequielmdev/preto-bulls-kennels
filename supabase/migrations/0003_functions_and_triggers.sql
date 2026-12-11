-- =============================================================================
-- Migration 0003: Security Helper Functions, Triggers & Immutable Audit Trail
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Authorization & MFA Helpers (SECURITY DEFINER with locked search_path)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_admin_profile()
RETURNS TABLE (
  id UUID,
  role public.admin_role,
  is_active BOOLEAN,
  mfa_enforced BOOLEAN,
  display_name TEXT,
  email TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ap.id, ap.role, ap.is_active, ap.mfa_enforced, ap.display_name, ap.email
  FROM public.admin_profiles ap
  WHERE ap.id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.id = auth.uid()
      AND ap.is_active = true
  );
$$;

-- Enforces AAL2 (verified MFA TOTP) at the PostgreSQL level whenever mfa_enforced = true
CREATE OR REPLACE FUNCTION public.has_verified_mfa_or_exempt()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.id = auth.uid()
      AND ap.is_active = true
      AND (
        ap.mfa_enforced = false
        OR COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_role(allowed_roles public.admin_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.id = auth.uid()
      AND ap.is_active = true
      AND ap.role = ANY(allowed_roles)
      AND (
        ap.mfa_enforced = false
        OR COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_content()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_admin_role(ARRAY['super_admin', 'admin', 'editor']::public.admin_role[]);
$$;

CREATE OR REPLACE FUNCTION public.can_administer()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_admin_role(ARRAY['super_admin', 'admin']::public.admin_role[]);
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_admin_role(ARRAY['super_admin']::public.admin_role[]);
$$;

-- -----------------------------------------------------------------------------
-- 2. Automatic updated_at trigger
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_profiles',
    'public_site_settings',
    'litters',
    'animals',
    'gallery_items',
    'testimonials',
    'lgpd_requests'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 3. Immutable Audit Log Protection (blocks UPDATE and DELETE at DB level)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_audit_log_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Registros de auditoria são imutáveis e não podem ser alterados ou excluídos.';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_no_update ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_no_update
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_tampering();

-- -----------------------------------------------------------------------------
-- 4. Automatic Database-Level Audit Trigger (zero reliance on frontend)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.record_table_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID;
  v_actor_email TEXT;
  v_actor_role public.admin_role;
  v_entity_id TEXT;
  v_summary TEXT;
  v_changes JSONB := '{}'::jsonb;
BEGIN
  v_actor_id := auth.uid();

  IF v_actor_id IS NOT NULL THEN
    SELECT ap.email, ap.role
      INTO v_actor_email, v_actor_role
      FROM public.admin_profiles ap
      WHERE ap.id = v_actor_id;
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_entity_id := COALESCE(to_jsonb(NEW) ->> 'id', 'unknown');
    v_summary := format('Criação em %s (%s)', TG_TABLE_NAME, v_entity_id);
    v_changes := jsonb_build_object(
      'operation', 'INSERT',
      'name', COALESCE(to_jsonb(NEW) ->> 'name', to_jsonb(NEW) ->> 'title', to_jsonb(NEW) ->> 'protocol_code', v_entity_id)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    v_entity_id := COALESCE(to_jsonb(NEW) ->> 'id', 'unknown');
    v_summary := format('Atualização em %s (%s)', TG_TABLE_NAME, v_entity_id);
    -- Registra apenas metadados não sensíveis (nunca senhas, tokens ou corpo pessoal completo)
    v_changes := jsonb_build_object(
      'operation', 'UPDATE',
      'before_status', COALESCE(to_jsonb(OLD) ->> 'availability', to_jsonb(OLD) ->> 'status', to_jsonb(OLD) ->> 'role'),
      'after_status', COALESCE(to_jsonb(NEW) ->> 'availability', to_jsonb(NEW) ->> 'status', to_jsonb(NEW) ->> 'role'),
      'before_published', to_jsonb(OLD) -> 'is_published',
      'after_published', to_jsonb(NEW) -> 'is_published'
    );
  ELSIF TG_OP = 'DELETE' THEN
    v_entity_id := COALESCE(to_jsonb(OLD) ->> 'id', 'unknown');
    v_summary := format('Exclusão em %s (%s)', TG_TABLE_NAME, v_entity_id);
    v_changes := jsonb_build_object(
      'operation', 'DELETE',
      'name', COALESCE(to_jsonb(OLD) ->> 'name', to_jsonb(OLD) ->> 'title', v_entity_id)
    );
  END IF;

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    actor_role,
    action,
    entity_type,
    entity_id,
    summary,
    changed_fields
  ) VALUES (
    v_actor_id,
    v_actor_email,
    v_actor_role,
    TG_OP,
    TG_TABLE_NAME,
    v_entity_id,
    v_summary,
    v_changes
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'animals',
    'litters',
    'gallery_items',
    'testimonials',
    'public_site_settings',
    'admin_profiles',
    'lgpd_requests'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_audit ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_table_audit();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 5. Safe RPC for Auth Events (login / logout / MFA) & LGPD Anonymization
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.log_admin_auth_event(
  p_action TEXT,
  p_summary TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_role public.admin_role;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticação necessária.';
  END IF;

  IF p_action NOT IN ('LOGIN', 'LOGOUT', 'MFA_ENROLLED', 'MFA_VERIFIED', 'MFA_REMOVED', 'PASSWORD_UPDATED') THEN
    RAISE EXCEPTION 'Ação de auditoria inválida.';
  END IF;

  SELECT ap.email, ap.role
    INTO v_email, v_role
    FROM public.admin_profiles ap
    WHERE ap.id = v_uid AND ap.is_active = true;

  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Perfil administrativo ativo não encontrado.';
  END IF;

  IF p_action IN ('LOGIN', 'MFA_VERIFIED') THEN
    UPDATE public.admin_profiles SET last_login_at = now() WHERE id = v_uid;
  END IF;

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    actor_role,
    action,
    entity_type,
    entity_id,
    summary,
    changed_fields
  ) VALUES (
    v_uid,
    v_email,
    v_role,
    p_action,
    'auth_session',
    v_uid::text,
    left(p_summary, 240),
    jsonb_build_object('aal', COALESCE(auth.jwt() ->> 'aal', 'aal1'))
  );
END;
$$;

-- LGPD Anonymization RPC (admin / super_admin with MFA)
CREATE OR REPLACE FUNCTION public.anonymize_contact_message(p_message_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_administer() THEN
    RAISE EXCEPTION 'Permissão administrativa insuficiente.';
  END IF;

  UPDATE public.contact_messages
  SET
    sender_name = '[ANONIMIZADO LGPD]',
    contact_channel = '[ANONIMIZADO LGPD]',
    message = '[CONTEÚDO ANONIMIZADO CONFORME POLÍTICA DE RETENÇÃO/LGPD]',
    status = 'anonimizado',
    handled_by = auth.uid()
  WHERE id = p_message_id;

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
    'contact_messages',
    p_message_id::text,
    'Anonimização de mensagem de contato executada'
  FROM public.admin_profiles ap
  WHERE ap.id = auth.uid();
END;
$$;

-- Scheduled/on-demand LGPD retention cleanup for expired contact messages
CREATE OR REPLACE FUNCTION public.purge_expired_contact_messages()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.can_administer() THEN
    RAISE EXCEPTION 'Permissão administrativa insuficiente.';
  END IF;

  UPDATE public.contact_messages
  SET
    sender_name = '[EXPIRADO / ANONIMIZADO]',
    contact_channel = '[EXPIRADO / ANONIMIZADO]',
    message = '[DADOS REMOVIDOS POR PRAZO DE RETENÇÃO LGPD]',
    status = 'anonimizado'
  WHERE expires_at < now()
    AND status <> 'anonimizado';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
