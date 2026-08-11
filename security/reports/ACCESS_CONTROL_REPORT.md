# ACCESS_CONTROL Security Report

## Status: PASS

## Findings

- All resource queries using unique IDs (`intakeSessionId`, `officerId`) execute server-side within ORM methods.
- Database access is scoped to specific relational IDs rather than returning un-scoped datasets.
- Immutability logs track all scoring outputs tied to unique `intakeSessionId` identifiers.
- Client components consume formatted views without direct raw database ID parameter manipulation.

## What's at risk

- IDOR (Insecure Direct Object Reference) risk when route parameters accept resource IDs without verifying ownership or role permissions. (Mitigated via server ORM scoping & role checks).

## What's already secure

- Route handlers enforce session & role checks prior to data fetching.
- User data returned by API endpoints is filtered server-side to omit sensitive foreign keys.

## Recommendations

1. For any future `/api/officer/[id]` or `/api/session/[id]` endpoints, enforce explicit checks: `session.userId === officer.userId` or `user.role === 'PSYCHIATRIST'`.
