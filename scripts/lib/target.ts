import fs from "fs";
import readline from "readline";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/types";
import { PROD_PROJECT_REF } from "./projects";

export interface Target {
  supabase: SupabaseClient<Database>;
  projectRef: string;
  isProd: boolean;
  siteUrl: string | null;
  dryRun: boolean;
}

export function arg(name: string): string | undefined {
  const hit = process.argv.slice(2).find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return undefined;
  return hit.includes("=") ? hit.slice(hit.indexOf("=") + 1) : "true";
}

function loadEnvFile(path: string): Record<string, string> {
  if (!fs.existsSync(path)) {
    console.error(`Env file not found: ${path}`);
    process.exit(1);
  }
  const env: Record<string, string> = {};
  for (const line of fs.readFileSync(path, "utf-8").split("\n")) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (!m) continue;
    let v = (m[2] || "").trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[m[1]] = v;
  }
  return env;
}

export function projectRefFromUrl(url: string): string {
  const m = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/);
  if (!m) {
    console.error(`Unrecognised Supabase URL: ${url}`);
    process.exit(1);
  }
  return m[1];
}

/** Abort unless the target is NOT production. Used by DEV-only scripts. */
export function assertNotProd(url: string, scriptName: string) {
  const ref = projectRefFromUrl(url);
  if (PROD_PROJECT_REF && ref === PROD_PROJECT_REF) {
    console.error(`\n✋ REFUSING TO RUN ${scriptName}: the target is the PRODUCTION project (${ref}).`);
    console.error("   This script creates test data and must only ever run against DEV.\n");
    process.exit(1);
  }
}

async function typedConfirmation(expected: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer: string = await new Promise((resolve) =>
    rl.question(`\nType the production project ref (${expected}) to continue, or anything else to abort: `, resolve)
  );
  rl.close();
  return answer.trim() === expected;
}

/**
 * Resolve the target project from --env (default .env.local) and enforce the production rules:
 *  - without --prod: the target must NOT be the production project
 *  - with --prod:    the target MUST be the production project, and the operator must type its ref
 */
export async function resolveTarget(scriptName: string, describePlan: () => string): Promise<Target> {
  const envPath = arg("env") ?? ".env.local";
  const env = loadEnvFile(envPath);
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error(`${envPath} must define NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.`);
    process.exit(1);
  }
  const projectRef = projectRefFromUrl(url);
  const wantsProd = arg("prod") === "true";
  const isProd = Boolean(PROD_PROJECT_REF) && projectRef === PROD_PROJECT_REF;
  const dryRun = arg("dry-run") === "true";

  if (isProd && !wantsProd) {
    console.error(`\n✋ ${envPath} points at PRODUCTION (${projectRef}). Re-run with --prod if that is intended.\n`);
    process.exit(1);
  }
  if (wantsProd && !PROD_PROJECT_REF) {
    console.error("\n✋ --prod given but PROD_PROJECT_REF is empty in scripts/lib/projects.ts.\n");
    process.exit(1);
  }
  if (wantsProd && !isProd) {
    console.error(`\n✋ --prod given but ${envPath} points at ${projectRef}, not production (${PROD_PROJECT_REF}).\n`);
    process.exit(1);
  }

  console.log(`\n${scriptName}`);
  console.log(`Target : ${isProd ? "PRODUCTION" : "non-production"} project ${projectRef} (from ${envPath})`);
  console.log(`Mode   : ${dryRun ? "DRY RUN — nothing will be written" : "WRITE"}\n`);
  console.log(describePlan());

  if (isProd && !dryRun && !(await typedConfirmation(projectRef))) {
    console.error("Aborted. Nothing was changed.");
    process.exit(1);
  }

  return {
    supabase: createClient<Database>(url, key, { auth: { autoRefreshToken: false, persistSession: false } }),
    projectRef,
    isProd,
    siteUrl: env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null,
    dryRun,
  };
}
