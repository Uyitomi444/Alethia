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
