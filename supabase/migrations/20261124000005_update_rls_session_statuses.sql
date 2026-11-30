-- Migration: 20261124000005_update_rls_session_statuses.sql
-- Description: Update RLS policies on assessment_sessions, responses, and media
--              to use the standardized session statuses ('awaiting_review', 'determined')
--              instead of legacy ('submitted', 'completed').

-- 1. Assessment sessions: Psychiatrist view policy
DROP POLICY IF EXISTS "sessions_select_psychiatrist" ON public.assessment_sessions;

CREATE POLICY "sessions_select_psychiatrist"
ON public.assessment_sessions
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  status IN ('awaiting_review', 'determined')
);

-- 2. Responses: Psychiatrist select policy
DROP POLICY IF EXISTS "responses_select_psychiatrist" ON public.responses;

CREATE POLICY "responses_select_psychiatrist"
ON public.responses
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  session_id IN (
    SELECT id FROM public.assessment_sessions
    WHERE status IN ('awaiting_review', 'determined')
  )
);

-- 3. Media: Psychiatrist select policy
DROP POLICY IF EXISTS "media_select_psychiatrist" ON public.media;

CREATE POLICY "media_select_psychiatrist"
ON public.media
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  session_id IN (
    SELECT id FROM public.assessment_sessions
    WHERE status IN ('awaiting_review', 'determined')
  )
);
