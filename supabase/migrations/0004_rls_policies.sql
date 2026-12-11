-- =============================================================================
-- Migration 0004: Strict Row Level Security (RLS) on ALL Public Tables
-- PRETO BULLS KENNELS — Supabase / PostgreSQL
-- =============================================================================
-- PRINCÍPIO: Nenhuma confiança no frontend. Toda leitura e escrita é validada
-- no PostgreSQL com privilégios mínimos, RBAC e verificação de MFA (AAL2).
-- =============================================================================

-- Revoke broad default privileges first
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;

-- Grant explicit minimal schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant explicit function execute permissions
GRANT EXECUTE ON FUNCTION public.get_my_admin_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_verified_mfa_or_exempt() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_admin_role(public.admin_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_manage_content() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_administer() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_admin_auth_event(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_contact_message(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_contact_messages() TO authenticated;

-- Enable AND Force RLS on EVERY table in public schema
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.public_site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_site_settings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.litters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litters FORCE ROW LEVEL SECURITY;

ALTER TABLE public.animals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.animals FORCE ROW LEVEL SECURITY;

ALTER TABLE public.animal_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.animal_media FORCE ROW LEVEL SECURITY;

ALTER TABLE public.litter_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litter_media FORCE ROW LEVEL SECURITY;

ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items FORCE ROW LEVEL SECURITY;

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials FORCE ROW LEVEL SECURITY;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages FORCE ROW LEVEL SECURITY;

ALTER TABLE public.lgpd_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lgpd_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_events FORCE ROW LEVEL SECURITY;

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_buckets FORCE ROW LEVEL SECURITY;

-- =============================================================================
-- TABLE GRANTS (Least Privilege)
-- =============================================================================

-- Anonymous visitors: ONLY SELECT on strictly public catalog/institutional tables
GRANT SELECT ON public.public_site_settings TO anon;
GRANT SELECT ON public.litters TO anon;
GRANT SELECT ON public.animals TO anon;
GRANT SELECT ON public.animal_media TO anon;
GRANT SELECT ON public.litter_media TO anon;
GRANT SELECT ON public.gallery_items TO anon;
GRANT SELECT ON public.testimonials TO anon;

-- Authenticated users: fine-grained grants controlled by RLS policies below
GRANT SELECT, INSERT, UPDATE, DELETE ON public.litters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.animals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.animal_media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.litter_media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;
GRANT SELECT, UPDATE ON public.public_site_settings TO authenticated;
GRANT SELECT, UPDATE ON public.admin_profiles TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT SELECT, UPDATE ON public.lgpd_requests TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT, UPDATE ON public.security_events TO authenticated;

-- rate_limit_buckets: ZERO access for anon or authenticated (service_role only)

-- =============================================================================
-- 1. admin_profiles policies
-- =============================================================================
DROP POLICY IF EXISTS "admin_profiles_select_self_or_super" ON public.admin_profiles;
CREATE POLICY "admin_profiles_select_self_or_super"
  ON public.admin_profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "admin_profiles_update_super_only" ON public.admin_profiles;
CREATE POLICY "admin_profiles_update_super_only"
  ON public.admin_profiles FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- INSERT/DELETE on admin_profiles happens ONLY via service_role (provisioning / Edge Function)

-- =============================================================================
-- 2. public_site_settings policies
-- =============================================================================
DROP POLICY IF EXISTS "site_settings_select_public" ON public.public_site_settings;
CREATE POLICY "site_settings_select_public"
  ON public.public_site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "site_settings_update_admin" ON public.public_site_settings;
CREATE POLICY "site_settings_update_admin"
  ON public.public_site_settings FOR UPDATE
  TO authenticated
  USING (public.can_administer())
  WITH CHECK (public.can_administer());

-- =============================================================================
-- 3. litters policies
-- =============================================================================
DROP POLICY IF EXISTS "litters_select_public_or_admin" ON public.litters;
CREATE POLICY "litters_select_public_or_admin"
  ON public.litters FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "litters_insert_content_manager" ON public.litters;
CREATE POLICY "litters_insert_content_manager"
  ON public.litters FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "litters_update_content_manager" ON public.litters;
CREATE POLICY "litters_update_content_manager"
  ON public.litters FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "litters_delete_admin" ON public.litters;
CREATE POLICY "litters_delete_admin"
  ON public.litters FOR DELETE
  TO authenticated
  USING (public.can_administer());

-- =============================================================================
-- 4. animals policies
-- =============================================================================
DROP POLICY IF EXISTS "animals_select_public_or_admin" ON public.animals;
CREATE POLICY "animals_select_public_or_admin"
  ON public.animals FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "animals_insert_content_manager" ON public.animals;
CREATE POLICY "animals_insert_content_manager"
  ON public.animals FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "animals_update_content_manager" ON public.animals;
CREATE POLICY "animals_update_content_manager"
  ON public.animals FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "animals_delete_admin" ON public.animals;
CREATE POLICY "animals_delete_admin"
  ON public.animals FOR DELETE
  TO authenticated
  USING (public.can_administer());

-- =============================================================================
-- 5. animal_media policies
-- =============================================================================
DROP POLICY IF EXISTS "animal_media_select_public_or_admin" ON public.animal_media;
CREATE POLICY "animal_media_select_public_or_admin"
  ON public.animal_media FOR SELECT
  TO anon, authenticated
  USING (
    public.can_manage_content()
    OR EXISTS (
      SELECT 1 FROM public.animals a
      WHERE a.id = animal_media.animal_id
        AND a.is_published = true
    )
  );

DROP POLICY IF EXISTS "animal_media_insert_content_manager" ON public.animal_media;
CREATE POLICY "animal_media_insert_content_manager"
  ON public.animal_media FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "animal_media_update_content_manager" ON public.animal_media;
CREATE POLICY "animal_media_update_content_manager"
  ON public.animal_media FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "animal_media_delete_content_manager" ON public.animal_media;
CREATE POLICY "animal_media_delete_content_manager"
  ON public.animal_media FOR DELETE
  TO authenticated
  USING (public.can_manage_content());

-- =============================================================================
-- 6. litter_media policies
-- =============================================================================
DROP POLICY IF EXISTS "litter_media_select_public_or_admin" ON public.litter_media;
CREATE POLICY "litter_media_select_public_or_admin"
  ON public.litter_media FOR SELECT
  TO anon, authenticated
  USING (
    public.can_manage_content()
    OR EXISTS (
      SELECT 1 FROM public.litters l
      WHERE l.id = litter_media.litter_id
        AND l.is_published = true
    )
  );

DROP POLICY IF EXISTS "litter_media_insert_content_manager" ON public.litter_media;
CREATE POLICY "litter_media_insert_content_manager"
  ON public.litter_media FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "litter_media_update_content_manager" ON public.litter_media;
CREATE POLICY "litter_media_update_content_manager"
  ON public.litter_media FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "litter_media_delete_content_manager" ON public.litter_media;
CREATE POLICY "litter_media_delete_content_manager"
  ON public.litter_media FOR DELETE
  TO authenticated
  USING (public.can_manage_content());

-- =============================================================================
-- 7. gallery_items policies
-- =============================================================================
DROP POLICY IF EXISTS "gallery_select_public_or_admin" ON public.gallery_items;
CREATE POLICY "gallery_select_public_or_admin"
  ON public.gallery_items FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.can_manage_content());

DROP POLICY IF EXISTS "gallery_insert_content_manager" ON public.gallery_items;
CREATE POLICY "gallery_insert_content_manager"
  ON public.gallery_items FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "gallery_update_content_manager" ON public.gallery_items;
CREATE POLICY "gallery_update_content_manager"
  ON public.gallery_items FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "gallery_delete_admin" ON public.gallery_items;
CREATE POLICY "gallery_delete_admin"
  ON public.gallery_items FOR DELETE
  TO authenticated
  USING (public.can_administer());

-- =============================================================================
-- 8. testimonials policies (ONLY published WITH explicit consent visible publicly)
-- =============================================================================
DROP POLICY IF EXISTS "testimonials_select_public_or_admin" ON public.testimonials;
CREATE POLICY "testimonials_select_public_or_admin"
  ON public.testimonials FOR SELECT
  TO anon, authenticated
  USING (
    (is_published = true AND has_publication_consent = true)
    OR public.can_manage_content()
  );

DROP POLICY IF EXISTS "testimonials_insert_content_manager" ON public.testimonials;
CREATE POLICY "testimonials_insert_content_manager"
  ON public.testimonials FOR INSERT
  TO authenticated
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "testimonials_update_content_manager" ON public.testimonials;
CREATE POLICY "testimonials_update_content_manager"
  ON public.testimonials FOR UPDATE
  TO authenticated
  USING (public.can_manage_content())
  WITH CHECK (public.can_manage_content());

DROP POLICY IF EXISTS "testimonials_delete_admin" ON public.testimonials;
CREATE POLICY "testimonials_delete_admin"
  ON public.testimonials FOR DELETE
  TO authenticated
  USING (public.can_administer());

-- =============================================================================
-- 9. contact_messages policies (PRIVATE — admin read/manage, Edge Function insert)
-- =============================================================================
DROP POLICY IF EXISTS "contact_messages_select_admin" ON public.contact_messages;
CREATE POLICY "contact_messages_select_admin"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING (public.can_administer());

DROP POLICY IF EXISTS "contact_messages_update_admin" ON public.contact_messages;
CREATE POLICY "contact_messages_update_admin"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING (public.can_administer())
  WITH CHECK (public.can_administer());

DROP POLICY IF EXISTS "contact_messages_delete_super" ON public.contact_messages;
CREATE POLICY "contact_messages_delete_super"
  ON public.contact_messages FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- =============================================================================
-- 10. lgpd_requests policies (PRIVATE — admin read/manage, Edge Function insert)
-- =============================================================================
DROP POLICY IF EXISTS "lgpd_requests_select_admin" ON public.lgpd_requests;
CREATE POLICY "lgpd_requests_select_admin"
  ON public.lgpd_requests FOR SELECT
  TO authenticated
  USING (public.can_administer());

DROP POLICY IF EXISTS "lgpd_requests_update_admin" ON public.lgpd_requests;
CREATE POLICY "lgpd_requests_update_admin"
  ON public.lgpd_requests FOR UPDATE
  TO authenticated
  USING (public.can_administer())
  WITH CHECK (public.can_administer());

-- =============================================================================
-- 11. audit_logs policies (APPEND-ONLY — admins can ONLY SELECT)
-- =============================================================================
DROP POLICY IF EXISTS "audit_logs_select_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.can_administer());

-- =============================================================================
-- 12. security_events policies (PRIVATE — admins can SELECT and mark resolved)
-- =============================================================================
DROP POLICY IF EXISTS "security_events_select_admin" ON public.security_events;
CREATE POLICY "security_events_select_admin"
  ON public.security_events FOR SELECT
  TO authenticated
  USING (public.can_administer());

DROP POLICY IF EXISTS "security_events_update_admin" ON public.security_events;
CREATE POLICY "security_events_update_admin"
  ON public.security_events FOR UPDATE
  TO authenticated
  USING (public.can_administer())
  WITH CHECK (public.can_administer());
