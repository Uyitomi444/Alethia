# Alethia — Go-Live Runbook

Work top to bottom. **[YOU]** steps happen in a browser or dashboard and involve accounts, billing or DNS.
**[CLAUDE]** steps are run from this repo, and each one is confirmed with you first because it touches production.
Tick each box as you go.

Accounts and approximate costs (check the live pricing pages before paying):

| Service | Plan | Approx. cost |
|---|---|---|
| Supabase (`Alethia Production` org) | Pro | $25 / month (includes compute credit for 1 small project) |
| Vercel | Pro | $20 / month platform fee (includes 1 deploying seat); extra deploying seats $20 / month each |
| Resend | Free | $0 (3,000 emails / month, 100 / day) |
| Sentry | Developer (free) | $0 |
| Domain (.ng / .com.ng) | — | yearly fee from your registrar |
| PITR (optional, **not** enabled) | — | ~$100 / month |

---

## 0. Before you start
- [ ] The code is merged and the production build passes (`npm run build` with the dev server stopped).
- [ ] You know the domain you will use, e.g. `alethia.com.ng`. Below it is called `YOUR-DOMAIN`.
- [ ] Your data-protection lead has confirmed the cross-border transfer: Supabase London and Vercel store or process health data outside Nigeria (NDPA).

## 1. Supabase production project — [YOU]
1. https://supabase.com/dashboard → click your organisation name (top left) → **New organization**.
   - Name: `Alethia Production` · Plan: **Pro** · enter the **company card** → **Create organization**.
2. In that org → **New project**:
   - Name `alethia-prod` · Region **London (eu-west-2)**.
   - Database password: **Generate a password** → save it in the company password manager. Do not paste it into chat.
   - **Create new project**, then wait until the status is "Healthy".
3. Copy the **project ref** from the address bar (the code after `/project/`) and send it to Claude.
4. In a terminal in this repo: `npx supabase@3.3.0 login` (opens the browser; approve).

## 2. Schema → production — [CLAUDE, with your OK]
1. Set `PROD_PROJECT_REF` in `scripts/lib/projects.ts` to the new ref (commit it; it is not secret).
2. `npx supabase@3.3.0 link --project-ref <PROD_REF>`
3. `npx supabase@3.3.0 db push --remote --dry-run`: you review the list, which must be exactly migrations 0001–0008 and **no seeds**.
4. `npx supabase@3.3.0 db push --remote --yes`
5. Run the verification query: RLS on every table, the bucket at 10 MB with `image/jpeg,audio/webm`, the status constraint, and `request_rate_limits` + `rate_limit_hit`.
6. Never run `scripts/seed-test-data.ts` or `scripts/dev-only/*` against production. The seed script refuses to run once `PROD_PROJECT_REF` is set.

## 3. Email (Resend) — [YOU]
1. https://resend.com → sign up with a company address → **Domains** → **Add domain** → `YOUR-DOMAIN` → region closest to you (e.g. eu-west-1).
2. Resend shows DNS records (MX, TXT/SPF, DKIM). Keep that page open for step 6.
3. **API Keys** → **Create API key** → name `supabase-auth-smtp`, permission **Sending access**, domain `YOUR-DOMAIN` → copy it **into the password manager** (it is shown once).

## 4. Auth settings → production — [CLAUDE, with your OK]
1. In `supabase/config.toml`, replace `YOUR-DOMAIN` (3 places: `site_url`, `additional_redirect_urls`, `admin_email`).
2. With the CLI linked to production (step 2.2), preview first, then push. The key is passed only in the shell, never written to a file:
   `RESEND_API_KEY='<paste from password manager>' npx supabase@3.3.0 config diff`  ← you review the diff
   `RESEND_API_KEY='<paste from password manager>' npx supabase@3.3.0 config push --yes`
3. This sets: public sign-ups **off**; Site URL `https://YOUR-DOMAIN`; redirect URL `https://YOUR-DOMAIN/auth/callback`; email confirmation **on**; minimum password length **12**; SMTP via Resend from `no-reply@YOUR-DOMAIN`; and the reset/invite email templates that link to `/auth/callback`.
4. [YOU] Check in the dashboard: **Authentication** → **Sign In / Providers**: "Allow new users to sign up" is **off** · **Emails** → **SMTP Settings**: host `smtp.resend.com`, sender `no-reply@YOUR-DOMAIN` · **URL Configuration**: Site URL and redirect URL as above.

## 5. Sentry — [YOU]
1. https://sentry.io → sign up → plan **Developer (free)** → **Create project** → platform **Next.js** → name `alethia`.
2. Skip the wizard. Go to **Settings** → **Projects** → `alethia` → **Client Keys (DSN)** → copy the DSN.
3. **Settings** → **Security & Privacy**: turn **on** "Data Scrubber" and "Use Default Scrubbers", and turn **on** "Prevent Storing of IP Addresses".

## 6. Domain & DNS — [YOU]
1. Buy `YOUR-DOMAIN` from an accredited .ng registrar (NiRA list: https://nira.org.ng). Enable auto-renew.
2. Don't change DNS yet. First do step 7 (Vercel), which tells you which records to add.

## 7. GitHub + Vercel — [YOU]
1. GitHub → **New repository** → name `alethia`, **Private** → create (no README).
2. Tell Claude the repo URL. Claude commits and pushes after you confirm (`git remote add origin …`, `git push -u origin main`).
3. https://vercel.com → sign up with GitHub → upgrade the team to **Pro** (company card).
4. **Add New…** → **Project** → import `alethia` → Framework **Next.js** (auto-detected). Don't deploy yet: open **Environment Variables** first.
5. Add each variable with **only "Production"** ticked (untick Preview and Development):

   | Name | Value | Sensitive |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<PROD_REF>.supabase.co` | no |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project settings → API keys → anon/publishable | no |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API keys → service_role/secret | **yes** |
   | `NEXT_PUBLIC_SITE_URL` | `https://YOUR-DOMAIN` | no |
   | `NEXT_PUBLIC_SENTRY_DSN` | from step 5 | no |

   Not needed in Vercel: the Resend key (only Supabase uses it) and the database password.
6. **Deploy**. Wait for "Ready".
7. Project → **Settings** → **Domains** → **Add** `YOUR-DOMAIN` (and `www.YOUR-DOMAIN`, set to redirect to the apex). Vercel shows the DNS records needed (an `A` record for the apex, a `CNAME` for `www`).
8. At your registrar's DNS panel, add:
   - the Vercel records from 7.7;
   - the Resend records from 3.2 (MX, SPF TXT, DKIM TXT). If an SPF record already exists, **merge** them into one.
9. Wait until Vercel shows the domain as **Valid** with a certificate, and Resend shows the domain as **Verified**. This can take minutes to hours.
10. Vercel → **Deployments** → latest → **Redeploy**, so `NEXT_PUBLIC_*` values are definitely baked into the build.

## 8. Go-live checks — [CLAUDE + YOU]
1. `node scripts/smoke-test.mjs https://YOUR-DOMAIN`: every line must say PASS.
2. Securityheaders.com → enter `https://YOUR-DOMAIN` → expect A or A+.
3. Password reset: on `/auth` click "Forgot password" with your own staff email → the email arrives from `no-reply@YOUR-DOMAIN` → the link opens **Set your password** → setting a 12+ character password returns you to sign-in.
4. Sentry: confirm the project shows "waiting for events" (no test error is sent to production).

## 9. Real data — [YOU fill in, CLAUDE runs with your OK]
1. `mkdir setup-data && cp scripts/templates/alethia-setup.example.json setup-data/alethia-setup.json`, then fill in the real agencies, centers (with workstation labels) and staff. `setup-data/` is git-ignored.
2. Create `.env.production.local` (git-ignored) with `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `NEXT_PUBLIC_SITE_URL` for production.
3. Dry runs (no writes, no confirmation needed):
   `npx tsx scripts/create-centers.ts --env=.env.production.local --prod --dry-run`
   `npx tsx scripts/create-user.ts --env=.env.production.local --prod --dry-run`
4. Real runs. Each prints the plan and asks you to **type the production ref**:
   `npx tsx scripts/create-centers.ts --env=.env.production.local --prod`
   `npx tsx scripts/create-user.ts --env=.env.production.local --prod`
   Each staff member receives an email to set their own password. No passwords are generated or shared.
5. Delete `.env.production.local` from the machine when finished, or keep it only on an encrypted company laptop.

## 10. On site: proctor registers each center PC
Do this once per workstation, on the **physical PC officers will use**, before the first session.

1. On that PC, open **Google Chrome** or **Microsoft Edge**. Safari is not supported: it can't record the required audio format.
2. Go to `https://YOUR-DOMAIN/auth` and sign in **as the proctor** for that center.
3. Click **Register this PC as a workstation** (top right) → pick the label taped to this PC (e.g. `WS-01`) → **Confirm & Register PC** → you should see "✓ This PC is now registered as WS-01" → **Done**.
4. Click **Sign Out**. The registration stays on this browser for 180 days; signing out does not remove it.
5. Go to `https://YOUR-DOMAIN/officer-station`. It must say **"Waiting for proctor assignment"**, not "This computer is not registered".
6. When Chrome asks for **camera** and **microphone** permission on first use, click **Allow**. If it was blocked: click the camera icon in the address bar → **Always allow** → reload.
7. Check the headset: click **Need help?** to confirm the page responds, and make sure the USB headset is the selected microphone (Chrome → Settings → Privacy → Site settings → Microphone).
8. Repeat for every PC. In the proctor portal's **Live Hall Monitor**, every station should now show without the "UNREGISTERED" tag.

Re-register a PC if its browser data is cleared, Chrome is reinstalled, or 180 days pass. Registering a label again moves that label to the new PC; the old PC stops working as that station.

## 11. After go-live
- [ ] Daily backups visible (see `BACKUP_RESTORE.md`).
- [ ] Spend caps: Supabase spend cap **on**; Vercel → Settings → Billing → set a spend notification.
- [ ] Remove anyone who no longer needs access (Supabase org members, Vercel team, Sentry, Resend).
- [ ] Calendar reminders: domain renewal; review the Sentry inbox weekly.
