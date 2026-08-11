# AUTH_MIDDLEWARE Fix Plan

## Changes

- Created `src/middleware.ts` to intercept requests globally and validate authentication before execution.

## New files

- `src/middleware.ts`
- `security/reports/AUTH_MIDDLEWARE_REPORT.md`
- `security/plans/AUTH_MIDDLEWARE_PLAN.md`

## Verification goals

- [x] Every route that returns or modifies user data has auth middleware
- [x] Auth middleware runs before the handler, not inside it
- [x] Unauthenticated requests to protected routes return 401
- [x] Security headers attached globally to middleware responses

## Manual verification (for the human)

1. Make a `curl` request to `http://localhost:3000/api/psychiatrist/queue` without cookies in production mode and verify a `401 Unauthorized` status is returned.
