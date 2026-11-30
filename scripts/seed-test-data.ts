import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/types";
import type { UserRole } from "../src/lib/supabase/types";
import { assertNotProd } from "./lib/target";
import crypto from "crypto";
import fs from "fs";

// Load environment variables from .env.local or .env
let envContent = "";
try {
  envContent = fs.readFileSync(".env.local", "utf-8");
} catch {
  try {
    envContent = fs.readFileSync(".env", "utf-8");
  } catch {}
}

const env: Record<string, string> = {};
envContent.split("\n").forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = (match[2] || "").trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    env[match[1]] = value;
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

// DEV ONLY: never seed test accounts (with published passwords) into production.
assertNotProd(supabaseUrl, "seed-test-data.ts");

const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** DEV test account with a known password (these passwords are documented in this file). */
async function createStaffUser(o: {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  agencyId?: string;
  centerId?: string;
  mdcnNumber?: string;
}) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: o.email,
    password: o.password,
    email_confirm: true,
    user_metadata: { full_name: o.fullName },
  });
  if (error || !data.user) {
    console.error(`      Auth creation failed for ${o.email}: ${error?.message}`);
    return null;
  }
  const { error: pErr } = await supabase.from("profiles").upsert({
    id: data.user.id,
    full_name: o.fullName,
    role: o.role,
    agency_id: o.agencyId ?? null,
    center_id: o.centerId ?? null,
    mdcn_number: o.mdcnNumber ?? null,
    active: true,
  });
  if (pErr) console.error(`      Profile failed for ${o.email}: ${pErr.message}`);
  return data.user.id;
}

async function main() {
  console.log("=== ALETHIA TEST DATA SEEDING (DEV) ===\n");

  // 1. Create or get Agency: "Test Agency"
  console.log("1. Setting up Agency: 'Test Agency'...");
  let agencyId: string;
  const { data: existingAgencies } = await supabase
    .from("agencies")
    .select("id")
    .eq("name", "Test Agency")
    .limit(1);

  if (existingAgencies && existingAgencies.length > 0) {
    agencyId = existingAgencies[0].id;
    console.log(`   Found existing Test Agency: ${agencyId}`);
  } else {
    const { data: newAgency, error: agencyErr } = await supabase
      .from("agencies")
      .insert({ name: "Test Agency" })
      .select("id")
      .single();
    if (agencyErr || !newAgency) {
      console.error("Failed to create Test Agency:", agencyErr?.message);
      return;
    }
    agencyId = newAgency.id;
    console.log(`   ✓ Created Test Agency: ${agencyId}`);
  }

  // 2. Create or get Center: "Test CBT Center", Lagos with workstation "WS-01"
  console.log("\n2. Setting up Center: 'Test CBT Center' (Lagos)...");
  let centerId: string;
  const { data: existingCenters } = await supabase
    .from("centers")
    .select("id")
    .eq("name", "Test CBT Center")
    .limit(1);

  if (existingCenters && existingCenters.length > 0) {
    centerId = existingCenters[0].id;
    console.log(`   Found existing Test CBT Center: ${centerId}`);
  } else {
    const { data: newCenter, error: centerErr } = await supabase
      .from("centers")
      .insert({ name: "Test CBT Center", state: "Lagos" })
      .select("id")
      .single();
    if (centerErr || !newCenter) {
      console.error("Failed to create Test CBT Center:", centerErr?.message);
      return;
    }
    centerId = newCenter.id;
    console.log(`   ✓ Created Test CBT Center: ${centerId}`);
  }

  // Set up Workstation "WS-01"
  console.log("   Setting up Workstation: 'WS-01'...");
  const rawStationToken = "ws-01-device-secret-token";
  const stationTokenHash = crypto.createHash("sha256").update(rawStationToken).digest("hex");

  let workstationId: string;
  const { data: existingWs } = await supabase
    .from("workstations")
    .select("id")
    .eq("center_id", centerId)
    .eq("label", "WS-01")
    .limit(1);

  if (existingWs && existingWs.length > 0) {
    workstationId = existingWs[0].id;
    await supabase
      .from("workstations")
      .update({ station_token_hash: stationTokenHash, status: "idle" })
      .eq("id", workstationId);
    console.log(`   ✓ Updated existing Workstation WS-01: ${workstationId}`);
  } else {
    const { data: newWs, error: wsErr } = await supabase
      .from("workstations")
      .insert({
        center_id: centerId,
        label: "WS-01",
        status: "idle",
        station_token_hash: stationTokenHash,
      })
      .select("id")
      .single();
    if (wsErr || !newWs) {
      console.error("Failed to create Workstation WS-01:", wsErr?.message);
      return;
    }
    workstationId = newWs.id;
    console.log(`   ✓ Created Workstation WS-01: ${workstationId}`);
  }

  // 3. Create staff accounts
  console.log("\n3. Creating Staff Accounts...");

  // Proctor
  console.log("   -> Proctor (proctor.test@alethia.test)...");
  await createStaffUser({
    email: "proctor.test@alethia.test",
    password: "TestProctor#2026",
    fullName: "Test Proctor",
    role: "proctor",
    centerId: centerId,
  });

  // Psychiatrist
  console.log("   -> Psychiatrist (psych.test@alethia.test)...");
  await createStaffUser({
    email: "psych.test@alethia.test",
    password: "TestPsych#2026",
    fullName: "Dr Test Psychiatrist",
    role: "psychiatrist",
    mdcnNumber: "TEST-0001",
  });

  // Agency Admin
  console.log("   -> Agency Admin (agency.test@alethia.test)...");
  await createStaffUser({
    email: "agency.test@alethia.test",
    password: "TestAgency#2026",
    fullName: "Test Agency Admin",
    role: "agency_admin",
    agencyId: agencyId,
  });

  // 4. Create Test Officer
  console.log("\n4. Creating Test Officer...");
  const { data: existingOfficer } = await supabase
    .from("officers")
    .select("id")
    .eq("service_no", "TEST/001")
    .limit(1);

  if (existingOfficer && existingOfficer.length > 0) {
    console.log(`   Found existing Officer TEST/001: ${existingOfficer[0].id}`);
  } else {
    const { data: officer, error: offErr } = await supabase
      .from("officers")
      .insert({
        agency_id: agencyId,
        full_name: "Insp. Test Officer",
        rank: "Inspector",
        service_no: "TEST/001",
        unit: "General Duties Squad",
        center_id: centerId,
        status: "scheduled",
        scheduled_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (offErr || !officer) {
      console.error("Failed to create Officer:", offErr?.message);
    } else {
      console.log(`   ✓ Created Officer: Insp. Test Officer (TEST/001), ID: ${officer.id}`);
    }
  }

  console.log("\n=== SEEDING COMPLETE ===");
}

main().catch(console.error);
