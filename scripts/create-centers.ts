/**
 * Create agencies, CBT centers and their workstations from a setup file.
 * Idempotent: existing rows (matched by name / center+label) are left as they are.
 *
 *   DEV : npx tsx scripts/create-centers.ts --file=setup-data/alethia-setup.json
 *   PROD: npx tsx scripts/create-centers.ts --file=setup-data/alethia-setup.json --env=.env.production.local --prod
 *   Add --dry-run to see the plan without writing anything.
 */
import { arg, resolveTarget } from "./lib/target";
import { loadSetupFile } from "./lib/setupFile";

async function main() {
  const file = arg("file") ?? "setup-data/alethia-setup.json";
  const setup = loadSetupFile(file);

  const t = await resolveTarget("Alethia: create agencies, centers & workstations", () =>
    [
      `Agencies (${setup.agencies.length}): ${setup.agencies.map((a) => a.name).join(", ") || "—"}`,
      `Centers (${setup.centers.length}):`,
      ...setup.centers.map((c) => `  • ${c.name}, ${c.state} — ${c.workstations.length} workstation(s): ${c.workstations.join(", ")}`),
    ].join("\n")
  );
  const db = t.supabase;

  for (const a of setup.agencies) {
    const name = a.name.trim();
    const { data: existing } = await db.from("agencies").select("id").eq("name", name).maybeSingle();
    if (existing) {
      console.log(`= agency exists   ${name}`);
    } else if (t.dryRun) {
      console.log(`+ agency (dry)    ${name}`);
    } else {
      const { error } = await db.from("agencies").insert({ name });
      if (error) throw new Error(`agency ${name}: ${error.message}`);
      console.log(`+ agency created  ${name}`);
    }
  }

  for (const c of setup.centers) {
    const name = c.name.trim();
    let { data: center } = await db.from("centers").select("id, state").eq("name", name).maybeSingle();
    if (center) {
      console.log(`= center exists   ${name}${center.state !== c.state ? `  (state in DB: ${center.state} — not changed)` : ""}`);
    } else if (t.dryRun) {
      console.log(`+ center (dry)    ${name}, ${c.state}`);
    } else {
      const { data, error } = await db.from("centers").insert({ name, state: c.state.trim() }).select("id, state").single();
      if (error || !data) throw new Error(`center ${name}: ${error?.message}`);
      center = data;
      console.log(`+ center created  ${name}, ${c.state}`);
    }

    const { data: existingWs } = center
      ? await db.from("workstations").select("label").eq("center_id", center.id)
      : { data: [] as { label: string }[] };
    const have = new Set((existingWs || []).map((w) => w.label));
    const missing = c.workstations.map((w) => w.trim()).filter((w) => !have.has(w));
    if (!missing.length) {
      console.log(`  = all ${c.workstations.length} workstation(s) exist`);
    } else if (t.dryRun || !center) {
      console.log(`  + workstations (dry): ${missing.join(", ")}`);
    } else {
      const { error } = await db
        .from("workstations")
        .insert(missing.map((label) => ({ center_id: center!.id, label, status: "idle" })));
      if (error) throw new Error(`workstations for ${name}: ${error.message}`);
      console.log(`  + workstations created: ${missing.join(", ")}`);
    }
  }
  console.log(`\nDone${t.dryRun ? " (dry run — nothing written)" : ""}.`);
}

main().catch((e) => {
  console.error(`\nFAILED: ${(e as Error).message}`);
  process.exit(1);
});
