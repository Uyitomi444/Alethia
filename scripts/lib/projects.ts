/**
 * Supabase project refs (not secret — they appear in every project URL).
 * Fill PROD_PROJECT_REF in as soon as the production project exists: every script uses it
 * to refuse accidental production runs.
 */
export const DEV_PROJECT_REF = "wlzxbjeybzzanjqalecm";
export const PROD_PROJECT_REF = ""; // e.g. "abcdefghijklmnopqrst" — set after creating alethia-prod
