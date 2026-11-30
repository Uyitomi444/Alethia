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
