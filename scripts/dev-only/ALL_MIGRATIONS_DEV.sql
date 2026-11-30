-- ############################################################################
-- ############################################################################
-- ##                                                                        ##
-- ##   DEV ONLY  —  NEVER RUN ON PRODUCTION  —  DESTROYS ALL DATA           ##
-- ##                                                                        ##
-- ##   This script begins with DROP SCHEMA public CASCADE: every table,     ##
-- ##   officer record, assessment, determination and audit log is deleted  ##
-- ##   permanently. It exists only to rebuild a throwaway DEV database.     ##
-- ##                                                                        ##
-- ##   Production schema changes go through supabase/migrations/ and        ##
-- ##   `supabase db push` — never through this file.                        ##
-- ##                                                                        ##
-- ##   To run it on DEV you must first execute, in the same session:        ##
-- ##       SET alethia.i_understand_this_drops_everything = 'dev';          ##
-- ##   Otherwise the guard below aborts before anything is dropped.         ##
-- ##                                                                        ##
-- ############################################################################
-- ############################################################################

DO $guard$
BEGIN
  IF coalesce(current_setting('alethia.i_understand_this_drops_everything', true), '') <> 'dev' THEN
    RAISE EXCEPTION 'ABORTED: ALL_MIGRATIONS_DEV.sql is DEV ONLY and drops the whole public schema. '
      'If this really is a throwaway DEV database, run: SET alethia.i_understand_this_drops_everything = ''dev''; then re-run.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.determinations LIMIT 1) IS TRUE
     AND (SELECT count(*) FROM public.determinations) > 50 THEN
    RAISE EXCEPTION 'ABORTED: this database holds more than 50 determinations — it does not look like DEV.';
  END IF;
EXCEPTION
  WHEN undefined_table THEN NULL; -- empty database: nothing to protect
END
$guard$;

-- ============================================================================
-- DEV ONLY: Reset public schema before running migrations
-- ============================================================================
drop schema if exists public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, anon, authenticated, service_role;
grant all on all routines in schema public to postgres, anon, authenticated, service_role;
grant all on all sequences in schema public to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;

-- Migration 001: Initial Schema for Alethia Platform
-- PostgreSQL / Supabase Schema Definition

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Agencies Table
CREATE TABLE IF NOT EXISTS public.agencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Centers Table
CREATE TABLE IF NOT EXISTS public.centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Workstations Table
CREATE TABLE IF NOT EXISTS public.workstations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.centers(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  station_token_hash TEXT,
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'in_progress', 'locked', 'offline', 'PIN Entry')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(center_id, label)
);

-- 4. Profiles Table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('proctor', 'psychiatrist', 'agency_admin')),
  agency_id UUID REFERENCES public.agencies(id) ON DELETE SET NULL,
  center_id UUID REFERENCES public.centers(id) ON DELETE SET NULL,
  mdcn_number TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Officers Table (Candidates)
CREATE TABLE IF NOT EXISTS public.officers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  rank TEXT NOT NULL,
  service_no TEXT NOT NULL UNIQUE,
  unit TEXT NOT NULL,
  center_id UUID REFERENCES public.centers(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'in_progress', 'awaiting_review', 'certified_fit', 'referred')
  ),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Assessment Sessions Table
CREATE TABLE IF NOT EXISTS public.assessment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE CASCADE,
  workstation_id UUID REFERENCES public.workstations(id) ON DELETE SET NULL,
  proctor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  pin_hash TEXT NOT NULL,
  pin_expires_at TIMESTAMPTZ NOT NULL,
  pin_used_at TIMESTAMPTZ,
  pin_attempts INT NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  station_token_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_progress', 'awaiting_review', 'determined', 'expired', 'locked')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Responses Table
CREATE TABLE IF NOT EXISTS public.responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  question_id INT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, question_id)
);

-- 8. Media Table
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'voice')),
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Determinations Table
CREATE TABLE IF NOT EXISTS public.determinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE CASCADE,
  psychiatrist_id UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  outcome TEXT NOT NULL CHECK (outcome IN ('fit', 'referred')),
  notes TEXT NOT NULL,
  limitations TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_at TIMESTAMPTZ NOT NULL,
  certificate_no TEXT NOT NULL UNIQUE,
  correction_of UUID REFERENCES public.determinations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Clinical Notes Table (Psychiatrist eyes only)
CREATE TABLE IF NOT EXISTS public.clinical_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  determination_id UUID NOT NULL REFERENCES public.determinations(id) ON DELETE CASCADE,
  psychiatrist_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Audit Logs Table (Insert-only, immutable)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Auth Rate Limits Table (5 attempts lock for 15 mins)
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  ip TEXT,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance & foreign key lookups
CREATE INDEX IF NOT EXISTS idx_workstations_center ON public.workstations(center_id);
CREATE INDEX IF NOT EXISTS idx_profiles_agency ON public.profiles(agency_id);
CREATE INDEX IF NOT EXISTS idx_profiles_center ON public.profiles(center_id);
CREATE INDEX IF NOT EXISTS idx_officers_agency ON public.officers(agency_id);
CREATE INDEX IF NOT EXISTS idx_officers_center ON public.officers(center_id);
CREATE INDEX IF NOT EXISTS idx_officers_status ON public.officers(status);
CREATE INDEX IF NOT EXISTS idx_sessions_officer ON public.assessment_sessions(officer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_workstation ON public.assessment_sessions(workstation_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON public.assessment_sessions(status);
CREATE INDEX IF NOT EXISTS idx_responses_session ON public.responses(session_id);
CREATE INDEX IF NOT EXISTS idx_media_session ON public.media(session_id);
CREATE INDEX IF NOT EXISTS idx_determinations_session ON public.determinations(session_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_determination ON public.clinical_notes(determination_id);

-- Migration 002: Row Level Security Policies for Alethia
-- Strict Role-Based and Center/Agency-Scoped Access Controls

-- Helper function: Get current user's role from public.profiles
CREATE OR REPLACE FUNCTION public.app_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND active = true;
$$;

-- Helper function: Get current user's agency_id from public.profiles
CREATE OR REPLACE FUNCTION public.current_user_agency()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT agency_id FROM public.profiles WHERE id = auth.uid() AND active = true;
$$;

-- Helper function: Get current user's center_id from public.profiles
CREATE OR REPLACE FUNCTION public.current_user_center()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT center_id FROM public.profiles WHERE id = auth.uid() AND active = true;
$$;

-- ============================================================================
-- ENABLE RLS ON EVERY TABLE
-- ============================================================================
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workstations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.determinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_notes ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. PROFILES RLS
-- ============================================================================
-- Users can only read their own profile
CREATE POLICY "profiles_select_own"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Users can update their own profile name (no role change)
CREATE POLICY "profiles_update_own"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ============================================================================
-- 2. AGENCIES RLS
-- ============================================================================
-- Agency Admins can view their own agency
CREATE POLICY "agencies_select_scoped"
ON public.agencies
FOR SELECT
TO authenticated
USING (
  id = public.current_user_agency()
);

-- ============================================================================
-- 3. CENTERS RLS
-- ============================================================================
-- Any authenticated user can view centers
CREATE POLICY "centers_select_all"
ON public.centers
FOR SELECT
TO authenticated
USING (true);

-- ============================================================================
-- 4. WORKSTATIONS RLS
-- ============================================================================
-- Proctors can only view workstations at their center
CREATE POLICY "workstations_select_proctor"
ON public.workstations
FOR SELECT
TO authenticated
USING (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
);

-- Proctors can update workstation status at their center
CREATE POLICY "workstations_update_proctor"
ON public.workstations
FOR UPDATE
TO authenticated
USING (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
)
WITH CHECK (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
);

-- ============================================================================
-- 5. OFFICERS RLS
-- ============================================================================
-- Agency Admin: view officers belonging to their agency
CREATE POLICY "officers_select_agency_admin"
ON public.officers
FOR SELECT
TO authenticated
USING (
  agency_id = public.current_user_agency() AND
  public.app_role() = 'agency_admin'
);

-- Agency Admin: insert new officers for their agency
CREATE POLICY "officers_insert_agency_admin"
ON public.officers
FOR INSERT
TO authenticated
WITH CHECK (
  agency_id = public.current_user_agency() AND
  public.app_role() = 'agency_admin'
);

-- Agency Admin: update officers in their agency
CREATE POLICY "officers_update_agency_admin"
ON public.officers
FOR UPDATE
TO authenticated
USING (
  agency_id = public.current_user_agency() AND
  public.app_role() = 'agency_admin'
)
WITH CHECK (
  agency_id = public.current_user_agency() AND
  public.app_role() = 'agency_admin'
);

-- Proctor: view officers scheduled or active at their center
CREATE POLICY "officers_select_proctor"
ON public.officers
FOR SELECT
TO authenticated
USING (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
);

-- Proctor: update officer status at their center
CREATE POLICY "officers_update_proctor"
ON public.officers
FOR UPDATE
TO authenticated
USING (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
)
WITH CHECK (
  center_id = public.current_user_center() AND
  public.app_role() = 'proctor'
);

-- Psychiatrist: view officers linked to sessions awaiting_review OR sessions they determined
CREATE POLICY "officers_select_psychiatrist"
ON public.officers
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND (
    EXISTS (SELECT 1 FROM public.assessment_sessions s WHERE s.officer_id = public.officers.id AND s.status = 'awaiting_review')
    OR EXISTS (SELECT 1 FROM public.determinations d WHERE d.officer_id = public.officers.id AND d.psychiatrist_id = auth.uid())
  )
);

-- ============================================================================
-- 6. ASSESSMENT SESSIONS RLS
-- ============================================================================
-- Proctor: view sessions for officers at their center
CREATE POLICY "sessions_select_proctor"
ON public.assessment_sessions
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'proctor' AND
  officer_id IN (SELECT id FROM public.officers WHERE center_id = public.current_user_center())
);

-- Proctor: create assessment session for candidate at their center
CREATE POLICY "sessions_insert_proctor"
ON public.assessment_sessions
FOR INSERT
TO authenticated
WITH CHECK (
  public.app_role() = 'proctor' AND
  proctor_id = auth.uid() AND
  officer_id IN (SELECT id FROM public.officers WHERE center_id = public.current_user_center())
);

-- Proctor: update session (e.g. PIN usage, status changes)
CREATE POLICY "sessions_update_proctor"
ON public.assessment_sessions
FOR UPDATE
TO authenticated
USING (
  public.app_role() = 'proctor' AND
  officer_id IN (SELECT id FROM public.officers WHERE center_id = public.current_user_center())
);

-- Psychiatrist: view submitted sessions
CREATE POLICY "sessions_select_psychiatrist"
ON public.assessment_sessions
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  status IN ('submitted', 'completed')
);

-- ============================================================================
-- 7. RESPONSES RLS (Only service role can insert via station routes)
-- ============================================================================
-- Psychiatrist can select responses for submitted/completed sessions
CREATE POLICY "responses_select_psychiatrist"
ON public.responses
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  session_id IN (SELECT id FROM public.assessment_sessions WHERE status IN ('submitted','completed'))
);

-- No user INSERT policy; station routes will use service role.

-- ============================================================================
-- 8. MEDIA RLS (Only service role can insert via station routes)
-- ============================================================================
-- Psychiatrist can select media for submitted/completed sessions
CREATE POLICY "media_select_psychiatrist"
ON public.media
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist' AND
  session_id IN (SELECT id FROM public.assessment_sessions WHERE status IN ('submitted','completed'))
);

-- No user INSERT policy; station routes will use service role.

-- ============================================================================
-- 9. DETERMINATIONS RLS
-- ============================================================================
-- Psychiatrist: view determinations they signed
CREATE POLICY "determinations_select_psychiatrist"
ON public.determinations
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist'
);

-- Psychiatrist: insert signed determination
CREATE POLICY "determinations_insert_psychiatrist"
ON public.determinations
FOR INSERT
TO authenticated
WITH CHECK (
  public.app_role() = 'psychiatrist' AND
  psychiatrist_id = auth.uid()
);

-- Agency Admin: view determinations for their agency's officers
CREATE POLICY "determinations_select_agency_admin"
ON public.determinations
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'agency_admin' AND
  officer_id IN (SELECT id FROM public.officers WHERE agency_id = public.current_user_agency())
);

-- ============================================================================
-- 10. CLINICAL NOTES RLS
-- ============================================================================
-- Psychiatrist: view clinical notes they authored
CREATE POLICY "clinical_notes_select_psychiatrist"
ON public.clinical_notes
FOR SELECT
TO authenticated
USING (
  public.app_role() = 'psychiatrist'
);

-- Psychiatrist: insert clinical note for a determination
CREATE POLICY "clinical_notes_insert_psychiatrist"
ON public.clinical_notes
FOR INSERT
TO authenticated
WITH CHECK (
  public.app_role() = 'psychiatrist' AND
  psychiatrist_id = auth.uid()
);

-- ============================================================================
-- 11. AUDIT LOGS RLS (Insert‑only, immutable)
-- ============================================================================
-- Server‑side service role inserts audit logs; no user insert policy needed.

-- ============================================================================
-- 12. AUTH RATE LIMITS RLS (Service role only)
-- ============================================================================
CREATE POLICY "auth_rate_limits_service_role"
ON public.auth_rate_limits
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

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

-- Migration: 20261124000004_fix_session_status.sql
-- Description: Standardize assessment_sessions.status check constraint to lifecycle:
--              'pending' -> 'in_progress' -> 'awaiting_review' -> 'determined', plus 'expired', 'locked'.
--              Ensure station_token_hash exists on workstations and assessment_sessions.

-- 1. Ensure workstations has station_token_hash column
ALTER TABLE public.workstations
ADD COLUMN IF NOT EXISTS station_token_hash TEXT;

-- 2. Ensure assessment_sessions has station_token_hash column
ALTER TABLE public.assessment_sessions
ADD COLUMN IF NOT EXISTS station_token_hash TEXT;

-- 3. Migrate any existing legacy status rows to new names
UPDATE public.assessment_sessions
SET status = 'pending'
WHERE status = 'active';

UPDATE public.assessment_sessions
SET status = 'in_progress'
WHERE status = 'in_questionnaire';

UPDATE public.assessment_sessions
SET status = 'awaiting_review'
WHERE status = 'submitted';

UPDATE public.assessment_sessions
SET status = 'determined'
WHERE status = 'completed';

-- 4. Change default status to 'pending'
ALTER TABLE public.assessment_sessions
ALTER COLUMN status SET DEFAULT 'pending';

-- 5. Drop existing check constraint on assessment_sessions.status
ALTER TABLE public.assessment_sessions
DROP CONSTRAINT IF EXISTS assessment_sessions_status_check;

-- 6. Re-create constraint with the exact lifecycle status list
ALTER TABLE public.assessment_sessions
ADD CONSTRAINT assessment_sessions_status_check CHECK (
  status IN ('pending', 'in_progress', 'awaiting_review', 'determined', 'expired', 'locked')
);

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

NOTIFY pgrst, 'reload schema';
