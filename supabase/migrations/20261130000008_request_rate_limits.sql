-- Migration: 20261130000008_request_rate_limits.sql
-- Description: Fixed-window request rate limiting (per IP / per key) for endpoints such as
--   forgot-password and the officer-station PIN check. Server (service role) only.

CREATE TABLE IF NOT EXISTS public.request_rate_limits (
  bucket       TEXT        NOT NULL,          -- e.g. 'forgot_password:ip'
  key          TEXT        NOT NULL,          -- e.g. client IP or lowercased email hash
  window_start TIMESTAMPTZ NOT NULL,
  hits         INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, key)
);

ALTER TABLE public.request_rate_limits ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role (which bypasses RLS) can touch this table.

CREATE INDEX IF NOT EXISTS idx_request_rate_limits_window ON public.request_rate_limits (window_start);

-- Atomically count a hit. Returns TRUE if the request is allowed, FALSE if over the limit.
CREATE OR REPLACE FUNCTION public.rate_limit_hit(
  p_bucket TEXT,
  p_key TEXT,
  p_max_hits INT,
  p_window_seconds INT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hits INT;
BEGIN
  INSERT INTO public.request_rate_limits AS r (bucket, key, window_start, hits)
  VALUES (p_bucket, p_key, now(), 1)
  ON CONFLICT (bucket, key) DO UPDATE
    SET hits = CASE
                 WHEN r.window_start < now() - make_interval(secs => p_window_seconds) THEN 1
                 ELSE r.hits + 1
               END,
        window_start = CASE
                 WHEN r.window_start < now() - make_interval(secs => p_window_seconds) THEN now()
                 ELSE r.window_start
               END
  RETURNING hits INTO v_hits;

  -- Opportunistic cleanup of stale rows (cheap; indexed).
  DELETE FROM public.request_rate_limits WHERE window_start < now() - interval '1 day';

  RETURN v_hits <= p_max_hits;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_hit(TEXT, TEXT, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_hit(TEXT, TEXT, INT, INT) TO service_role;
REVOKE ALL ON TABLE public.request_rate_limits FROM anon, authenticated;
