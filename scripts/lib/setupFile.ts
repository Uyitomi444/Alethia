import fs from "fs";
import type { UserRole } from "../../src/lib/supabase/types";

export interface SetupFile {
  agencies: { name: string }[];
  centers: { name: string; state: string; workstations: string[] }[];
  staff: {
    email: string;
    full_name: string;
    role: UserRole;
    agency?: string; // agency name — required for agency_admin
    center?: string; // center name — required for proctor
    mdcn_number?: string; // required for psychiatrist
  }[];
}

const ROLES: UserRole[] = ["proctor", "psychiatrist", "agency_admin"];

/** Load and validate the setup JSON. Exits with a list of every problem found. */
export function loadSetupFile(path: string): SetupFile {
  if (!fs.existsSync(path)) {
    console.error(`Setup file not found: ${path}\nCopy scripts/templates/alethia-setup.example.json and fill it in.`);
    process.exit(1);
  }
  let data: SetupFile;
  try {
    data = JSON.parse(fs.readFileSync(path, "utf-8"));
  } catch (e) {
    console.error(`${path} is not valid JSON: ${(e as Error).message}`);
    process.exit(1);
  }
  const errors: string[] = [];
  data.agencies ??= [];
  data.centers ??= [];
  data.staff ??= [];
  const agencyNames = new Set(data.agencies.map((a) => a.name?.trim()));
  const centerNames = new Set(data.centers.map((c) => c.name?.trim()));

  data.agencies.forEach((a, i) => !a.name?.trim() && errors.push(`agencies[${i}]: name is required`));
  data.centers.forEach((c, i) => {
    if (!c.name?.trim()) errors.push(`centers[${i}]: name is required`);
    if (!c.state?.trim()) errors.push(`centers[${i}] (${c.name}): state is required`);
    if (!Array.isArray(c.workstations) || c.workstations.length === 0)
      errors.push(`centers[${i}] (${c.name}): list at least one workstation label, e.g. ["WS-01"]`);
    const dup = (c.workstations || []).filter((w, j, arr) => arr.indexOf(w) !== j);
    if (dup.length) errors.push(`centers[${i}] (${c.name}): duplicate workstation labels ${dup.join(", ")}`);
  });
  const seen = new Set<string>();
  data.staff.forEach((s, i) => {
    const where = `staff[${i}] (${s.email ?? "?"})`;
    const email = s.email?.trim().toLowerCase();
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push(`${where}: valid email is required`);
    if (email && seen.has(email)) errors.push(`${where}: duplicate email`);
    if (email) seen.add(email);
    if (!s.full_name?.trim()) errors.push(`${where}: full_name is required`);
    if (!ROLES.includes(s.role)) errors.push(`${where}: role must be one of ${ROLES.join(", ")}`);
    if (s.role === "agency_admin" && !s.agency) errors.push(`${where}: agency_admin needs "agency"`);
    if (s.role === "proctor" && !s.center) errors.push(`${where}: proctor needs "center"`);
    if (s.role === "psychiatrist" && !s.mdcn_number?.trim()) errors.push(`${where}: psychiatrist needs "mdcn_number"`);
    // Agencies/centers may already exist in the database, so only warn here; the scripts re-check.
    if (s.agency && !agencyNames.has(s.agency)) console.warn(`  note: ${where} agency "${s.agency}" is not in this file (must already exist)`);
    if (s.center && !centerNames.has(s.center)) console.warn(`  note: ${where} center "${s.center}" is not in this file (must already exist)`);
  });

  if (errors.length) {
    console.error(`\n${path} has ${errors.length} problem(s):\n  - ${errors.join("\n  - ")}\n`);
    process.exit(1);
  }
  return data;
}
