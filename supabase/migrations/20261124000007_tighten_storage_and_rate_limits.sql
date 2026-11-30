-- Migration: 20261124000007_tighten_storage_and_rate_limits.sql
-- Description:
--   1. auth_rate_limits: no policies at all. The only existing policy was
--      FOR ALL TO service_role USING (true) — it granted nothing to anon/authenticated
--      and is redundant because service_role bypasses RLS. With RLS on and zero
--      policies, only the server (service role) can read or write this table.
--   2. storage.objects: psychiatrists may read assessment media only for sessions that
--      are awaiting_review or determined (same rule as public.media RLS).
--      Object names are "<session_id>/<kind>.<ext>".
--   3. assessment-media bucket: 10 MB limit; only image/jpeg and audio/webm
--      (what the officer station uploads).

-- 1. Rate limits: service role only
DROP POLICY IF EXISTS "auth_rate_limits_service_role" ON public.auth_rate_limits;
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;

-- 2. Psychiatrist storage read access follows session status
DROP POLICY IF EXISTS "assessment_media_select_psychiatrist" ON storage.objects;
CREATE POLICY "assessment_media_select_psychiatrist"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'assessment-media'
  AND public.app_role() = 'psychiatrist'
  AND EXISTS (
    SELECT 1
    FROM public.assessment_sessions s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.status IN ('awaiting_review', 'determined')
  )
);

-- 3. Bucket limits
UPDATE storage.buckets
SET file_size_limit = 10485760,                         -- 10 MB
    allowed_mime_types = ARRAY['image/jpeg', 'audio/webm']
WHERE id = 'assessment-media';
