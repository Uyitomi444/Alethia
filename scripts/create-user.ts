/**
 * Create staff accounts from the "staff" list in a setup file and email each person an
 * invitation to set their own password (via the Resend SMTP configured in Supabase Auth).
 * No passwords are generated, stored or printed.
 *
 * Idempotent: if an account already exists, its profile (name, role, agency, center, MDCN)
 * is updated and no new invite is sent unless --resend-invites is given.
 *
 *   DEV : npx tsx scripts/create-user.ts --file=setup-data/alethia-setup.json
 *   PROD: npx tsx scripts/create-user.ts --file=setup-data/alethia-setup.json --env=.env.production.local --prod
 *   Add --dry-run to see the plan without writing anything.
 */
import { arg, resolveTarget } from "./lib/target";
import { loadSetupFile } from "./lib/setupFile";

async function findUserIdByEmail(
  db: Awaited<ReturnType<typeof resolveTarget>>["supabase"],
  email: string
): Promise<string | null> {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  const file = arg("file") ?? "setup-data/alethia-setup.json";
  const setup = loadSetupFile(file);
  const resend = arg("resend-invites") === "true";

  const t = await resolveTarget("Alethia: create staff accounts (email invites)", () =>
    [
      `Staff (${setup.staff.length}):`,
      ...setup.staff.map(
        (s) =>
          `  • ${s.email} — ${s.full_name} — ${s.role}${s.agency ? ` @ ${s.agency}` : ""}${s.center ? ` @ ${s.center}` : ""}${s.mdcn_number ? ` (MDCN ${s.mdcn_number})` : ""}`
      ),
      "New accounts receive an email invitation to set their own password.",
    ].join("\n")
  );
  const db = t.supabase;
  if (!t.siteUrl) {
    console.error("NEXT_PUBLIC_SITE_URL must be set in the env file (used for the invitation link).");
    process.exit(1);
  }

  // Resolve agency / center names to ids.
  const { data: agencies } = await db.from("agencies").select("id, name");
  const { data: centers } = await db.from("centers").select("id, name");
  const agencyId = (n?: string) => (n ? agencies?.find((a) => a.name === n)?.id ?? null : null);
  const centerId = (n?: string) => (n ? centers?.find((c) => c.name === n)?.id ?? null : null);

  let failures = 0;
  for (const s of setup.staff) {
    const email = s.email.trim().toLowerCase();
    const aId = agencyId(s.agency);
    const cId = centerId(s.center);
    if (s.agency && !aId) {
      console.error(`✗ ${email}: agency "${s.agency}" not found — run create-centers.ts first`);
      failures++;
      continue;
    }
    if (s.center && !cId) {
      console.error(`✗ ${email}: center "${s.center}" not found — run create-centers.ts first`);
      failures++;
      continue;
    }

    let userId = await findUserIdByEmail(db, email);
    const isNew = !userId;
    if (t.dryRun) {
      console.log(`${isNew ? "+ invite (dry)" : "= exists (dry)"}  ${email}  ${s.role}`);
      continue;
    }

    if (isNew || resend) {
      const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${t.siteUrl}/auth/set-password`,
        data: { full_name: s.full_name.trim() },
      });
      if (error || !data.user) {
        console.error(`✗ ${email}: invite failed — ${error?.message}`);
        failures++;
        continue;
      }
      userId = data.user.id;
    }

    const { error: pErr } = await db.from("profiles").upsert({
      id: userId!,
      full_name: s.full_name.trim(),
      role: s.role,
      agency_id: s.role === "agency_admin" ? aId : null,
      center_id: s.role === "proctor" ? cId : null,
      mdcn_number: s.role === "psychiatrist" ? s.mdcn_number!.trim() : null,
      active: true,
    });
    if (pErr) {
      console.error(`✗ ${email}: profile write failed — ${pErr.message}`);
      failures++;
      continue;
    }
    console.log(`${isNew ? "+ invited      " : resend ? "~ re-invited   " : "= updated      "}${email}  ${s.role}`);
  }

  console.log(`\nDone${t.dryRun ? " (dry run — nothing written)" : ""}. ${failures ? `${failures} FAILED.` : ""}`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(`\nFAILED: ${(e as Error).message}`);
  process.exit(1);
});
