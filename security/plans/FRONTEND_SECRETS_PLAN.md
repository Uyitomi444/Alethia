# FRONTEND_SECRETS Fix Plan

## Changes

- Verified complete isolation of server-side environment variables (`GROQ_API_KEY`, `DATABASE_URL`) from frontend client bundles.

## New files

- `security/reports/FRONTEND_SECRETS_REPORT.md`
- `security/plans/FRONTEND_SECRETS_PLAN.md`

## Verification goals

- [x] No secret keys in any frontend file
- [x] All sensitive API calls proxy through backend routes
- [x] Only publishable/public keys are in client-side code
- [x] No public env var holds a secret

## Manual verification (for the human)

1. Open DevTools in your browser on `http://localhost:3000`.
2. Inspect the **Sources** tab and search bundled JavaScript for `GROQ` or `sk_` to confirm no server secrets are present in the build bundle.
