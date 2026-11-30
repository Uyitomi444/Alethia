-- Migration: 20261124000006_station_progress.sql
-- Description: Persist officer-station progress so a reload resumes at the right step.
--   * assessment_sessions.consented_at records when the officer accepted the consent terms.
--   * media gets one row per (session_id, kind); duplicate captures are collapsed first.

ALTER TABLE public.assessment_sessions
  ADD COLUMN IF NOT EXISTS consented_at TIMESTAMPTZ;

-- Keep only the newest media row per (session_id, kind)
DELETE FROM public.media m
USING public.media newer
WHERE m.session_id = newer.session_id
  AND m.kind = newer.kind
  AND (m.created_at, m.id) < (newer.created_at, newer.id);

CREATE UNIQUE INDEX IF NOT EXISTS media_session_kind_key
  ON public.media (session_id, kind);
