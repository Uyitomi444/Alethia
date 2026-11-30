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
