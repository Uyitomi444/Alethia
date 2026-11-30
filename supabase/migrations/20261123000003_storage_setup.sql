-- Migration 003: Storage Bucket Setup for Alethia
-- Sets up the private 'assessment-media' bucket with strict RLS policies

-- 1. Create the bucket as private (public = false) - safe to re-run
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'assessment-media',
  'assessment-media',
  false,
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage RLS: Psychiatrist can read files via signed URLs
DROP POLICY IF EXISTS "assessment_media_select_psychiatrist" ON storage.objects;
CREATE POLICY "assessment_media_select_psychiatrist"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'assessment-media' AND
  public.app_role() = 'psychiatrist'
);

-- 3. Storage RLS: Service role can upload files from server actions / endpoints
DROP POLICY IF EXISTS "assessment_media_insert_service_role" ON storage.objects;
CREATE POLICY "assessment_media_insert_service_role"
ON storage.objects
FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'assessment-media');

DROP POLICY IF EXISTS "assessment_media_select_service_role" ON storage.objects;
CREATE POLICY "assessment_media_select_service_role"
ON storage.objects
FOR SELECT
TO service_role
USING (bucket_id = 'assessment-media');
