# Alethia — Backups & Restore (production)

## What is backed up

| Data | Where it lives | Backed up by | Retention |
|---|---|---|---|
| Database (officers, sessions, answers, determinations, audit log, auth users) | Supabase Postgres (`alethia-prod`) | Supabase daily backups (Pro plan) | 7 days |
| Identity photos and voice recordings | Supabase Storage bucket `assessment-media` | **Not** covered by database backups | — see "Storage" below |
| Application code | GitHub (private repo) + Vercel deployments | Git history | permanent |
| Configuration (auth settings, email templates) | `supabase/config.toml`, `supabase/templates/` in git | Git | permanent |
| Secrets (keys, DB password) | Password manager, Vercel env vars | Password manager | — |

## Confirm daily backups are on

1. Supabase dashboard → select **Alethia Production** org → **alethia-prod**.
2. Left sidebar → **Database** → **Backups** → **Scheduled backups**.
3. You should see one backup per day. The first one appears about 24 hours after the project is created.

If the page says backups are unavailable, the organisation is still on the Free plan. Upgrade it to Pro: **Organization settings** → **Billing**.

## Restore the database from a daily backup

> Restoring **replaces the whole database** with the backup. Everything written after that backup is lost, including assessments, determinations and audit entries. The project is unavailable while it restores, usually a few minutes; longer for large databases.

1. Decide the restore point, and write down what will be lost (check `audit_logs` for activity since the backup).
2. Tell centers to stop assessments, and tell psychiatrists to stop signing off.
3. Supabase dashboard → **alethia-prod** → **Database** → **Backups** → **Scheduled backups**.
4. Find the backup by date, then click **Restore** and confirm.
5. Wait until the project status returns to **Healthy**.
6. Check: log in as an agency admin and open the roster, then run `node scripts/smoke-test.mjs https://YOUR-DOMAIN`.
7. Record the restore (date, backup used, reason, data lost) in your incident log.

## Restore to a new project instead (safer for investigations)

Use this to recover specific rows without overwriting production.

1. Dashboard → **Database** → **Backups** → choose a backup → **Restore to new project** (if offered for your plan). Otherwise download the backup file.
2. Query the restored copy and copy back only the rows you need.
3. Delete the temporary project afterwards; it is billed while it exists.

## Extra safety: your own logical dump (free)

Supabase's daily backups are kept for only 7 days. To keep longer history, take a dump from a trusted machine, for example weekly:

```bash
npx supabase@3.3.0 link --project-ref <PROD_REF>
npx supabase@3.3.0 db dump --remote --data-only -f backups/alethia-$(date +%F)-data.sql
npx supabase@3.3.0 db dump --remote -f backups/alethia-$(date +%F)-schema.sql
```

The dump contains personal health data. Store it encrypted, in company-controlled storage only. **Never commit it to git**: `backups/` must stay out of the repository.

## Storage (photos and voice recordings)

Database backups do **not** include files in the `assessment-media` bucket. After a database restore, `media` rows will still point at the files; those files are not rolled back, and deleted files are not recovered.

For a stronger guarantee, decide with the clinical lead how long media must be kept. Then either:
- periodically copy the bucket to company-controlled storage using the Supabase Storage S3-compatible API, or
- accept that media is not restorable and record that decision in your data-protection documentation.

## Point-in-Time Recovery (PITR) — not enabled

PITR restores to any second instead of one point a day. **It is not enabled.** If you decide you need it:

- Cost: about **$100 / month** for 7-day retention, billed hourly. It is not covered by the spend cap. Longer retention costs more.
- Enable: dashboard → **Project settings** → **Add-ons** → **Point in time recovery**. It may also require a larger compute size; the dashboard shows this before you confirm.
