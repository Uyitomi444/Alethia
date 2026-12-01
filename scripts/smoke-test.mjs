#!/usr/bin/env node
/**
 * Alethia go-live smoke test. Read-only: sends only GET requests and logged-out API calls.
 *
 *   node scripts/smoke-test.mjs https://your-domain
 *
 * Exits 0 if every check passes, 1 otherwise.
 */
const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/smoke-test.mjs https://your-domain");
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok, detail });

async function get(path, opts = {}) {
  const res = await fetch(base + path, { redirect: "manual", ...opts });
  const text = opts.method === "HEAD" ? "" : await res.text();
  return { res, text };
}

async function run() {
  // 1. Landing page
  const landing = await get("/");
  check("Landing page returns 200", landing.res.status === 200, `status ${landing.res.status}`);

  // 2. Security headers (on the landing page)
  const h = landing.res.headers;
  const csp = h.get("content-security-policy") || "";
  check("Content-Security-Policy with nonce + frame-ancestors 'none'", /nonce-/.test(csp) && /frame-ancestors 'none'/.test(csp), csp ? csp.slice(0, 80) + "…" : "missing");
  check("Strict-Transport-Security", /max-age=\d{7,}/.test(h.get("strict-transport-security") || ""), h.get("strict-transport-security") || "missing");
  check("X-Frame-Options: DENY", h.get("x-frame-options") === "DENY", h.get("x-frame-options") || "missing");
  check("X-Content-Type-Options: nosniff", h.get("x-content-type-options") === "nosniff", h.get("x-content-type-options") || "missing");
  check("Referrer-Policy: strict-origin-when-cross-origin", h.get("referrer-policy") === "strict-origin-when-cross-origin", h.get("referrer-policy") || "missing");
  check("Permissions-Policy denies camera/microphone on /", /camera=\(\)/.test(h.get("permissions-policy") || "") && /microphone=\(\)/.test(h.get("permissions-policy") || ""), h.get("permissions-policy") || "missing");
  check("No X-Powered-By header", !h.get("x-powered-by"), h.get("x-powered-by") || "absent");

  // 3. Auth page
  const auth = await get("/auth");
  check("/auth loads (200)", auth.res.status === 200, `status ${auth.res.status}`);

  // 4. Protected pages redirect when logged out
  for (const p of ["/proctor", "/psychiatrist", "/agency"]) {
    const r = await get(p);
    const loc = r.res.headers.get("location") || "";
    check(`${p} redirects to /auth when logged out`, [307, 308, 302].includes(r.res.status) && loc.includes("/auth"), `${r.res.status} → ${loc || "no redirect"}`);
  }

  // 5. Protected APIs return 401 when logged out
  for (const p of ["/api/proctor", "/api/psychiatrist", "/api/agency", "/api/auth/me", "/api/files/certificates/ALT-0000-TEST.pdf"]) {
    const r = await get(p);
    check(`${p} → 401 logged out`, r.res.status === 401, `status ${r.res.status}`);
  }

  // 6. Officer station: page has camera/mic permission; API says "not registered" for this machine
  const station = await get("/officer-station");
  const pp = station.res.headers.get("permissions-policy") || "";
  check("/officer-station loads (200)", station.res.status === 200, `status ${station.res.status}`);
  check("/officer-station allows camera+microphone for self", /camera=\(self\)/.test(pp) && /microphone=\(self\)/.test(pp), pp || "missing");
  const session = await get("/api/station");
  let sessionBody = {};
  try {
    sessionBody = JSON.parse(session.text);
  } catch {}
  check("Officer station reports 'not registered' for an unregistered PC", sessionBody.registered === false, session.text.slice(0, 120));

  // 7. Public verify endpoint: unknown number → 404, no data leak
  const verify = await get("/api/verify/ALT-0000-DOES-NOT-EXIST");
  check("Unknown certificate → 404 on /api/verify", verify.res.status === 404, `status ${verify.res.status}`);

  // 8. Wrong password gets the friendly message
  const login = await fetch(base + "/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "nobody@alethia.test", password: "wrong-password" }) });
  const loginBody = await login.json().catch(() => ({}));
  check("Wrong password → 401 'Wrong email or password.'", login.status === 401 && loginBody.error === "Wrong email or password.", `${login.status} ${loginBody.error}`);

  // 9. HTTPS redirect (only meaningful for https bases)
  if (base.startsWith("https://")) {
    const httpUrl = base.replace(/^https:/, "http:");
    try {
      const r = await fetch(httpUrl + "/", { redirect: "manual" });
      check("http:// redirects to https://", [301, 302, 307, 308].includes(r.status) && (r.headers.get("location") || "").startsWith("https://"), `${r.status} → ${r.headers.get("location")}`);
    } catch (e) {
      check("http:// redirects to https://", false, e.message);
    }
  }
}

run()
  .catch((e) => check("Smoke test ran without network errors", false, e.message))
  .finally(() => {
    const width = Math.max(...results.map((r) => r.name.length));
    for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(width)}  ${r.detail}`);
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed}/${results.length} checks passed against ${base}`);
    process.exit(failed ? 1 : 0);
  });
