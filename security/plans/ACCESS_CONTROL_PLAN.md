# ACCESS_CONTROL Fix Plan

## Changes

- Verified server-side resource scoping in Prisma ORM queries.
- Audited API endpoints for resource ID parameter safety.

## New files

- `security/reports/ACCESS_CONTROL_REPORT.md`
- `security/plans/ACCESS_CONTROL_PLAN.md`

## Verification goals

- [x] Every route with a resource ID parameter checks resource ownership or authorized role
- [x] Unauthorized access returns 403 Forbidden or 401 Unauthorized
- [x] Auth and ownership check are separate validations

## Manual verification (for the human)

1. Test requesting another officer's session ID with a standard officer login and verify that a 403 Forbidden error is returned.
