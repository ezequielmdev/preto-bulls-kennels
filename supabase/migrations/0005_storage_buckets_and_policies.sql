-- =============================================================================
-- Migration 0005: Supabase Storage Buckets & Strict Access Policies
-- PRETO BULLS KENNELS — Supabase Storage
-- =============================================================================

-- 1. Public catalog media bucket (ONLY photos/videos of animals, litters, gallery, brand)
-- NEVER store personal documents or client PII in this bucket.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'public-media',
  'public-media',
  true,
  15728640, -- 15 MB max per file
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Private documents bucket (pedigrees with personal info, vet certs, LGPD records)
-- Accessed EXCLUSIVELY by authenticated admins via short-lived signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'private-documents',
  'private-documents',
  false,
  10485760, -- 10 MB max per document
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- =============================================================================
-- Storage RLS Policies (storage.objects)
-- =============================================================================

-- Public read ONLY on public-media
DROP POLICY IF EXISTS "public_media_read_all" ON storage.objects;
CREATE POLICY "public_media_read_all"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'public-media');

-- Upload to public-media ONLY by verified active content managers (with MFA)
DROP POLICY IF EXISTS "public_media_insert_admin" ON storage.objects;
CREATE POLICY "public_media_insert_admin"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'public-media'
    AND public.can_manage_content()
    AND (storage.foldername(name))[1] IN ('animals', 'litters', 'gallery', 'testimonials', 'brand')
  );

DROP POLICY IF EXISTS "public_media_update_admin" ON storage.objects;
CREATE POLICY "public_media_update_admin"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'public-media' AND public.can_manage_content())
  WITH CHECK (bucket_id = 'public-media' AND public.can_manage_content());

DROP POLICY IF EXISTS "public_media_delete_admin" ON storage.objects;
CREATE POLICY "public_media_delete_admin"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'public-media' AND public.can_manage_content());

-- Private documents: strictly admin/super_admin with verified MFA
DROP POLICY IF EXISTS "private_docs_select_admin" ON storage.objects;
CREATE POLICY "private_docs_select_admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'private-documents' AND public.can_administer());

DROP POLICY IF EXISTS "private_docs_insert_admin" ON storage.objects;
CREATE POLICY "private_docs_insert_admin"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'private-documents' AND public.can_administer());

DROP POLICY IF EXISTS "private_docs_update_admin" ON storage.objects;
CREATE POLICY "private_docs_update_admin"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'private-documents' AND public.can_administer())
  WITH CHECK (bucket_id = 'private-documents' AND public.can_administer());

DROP POLICY IF EXISTS "private_docs_delete_admin" ON storage.objects;
CREATE POLICY "private_docs_delete_admin"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'private-documents' AND public.can_administer());
