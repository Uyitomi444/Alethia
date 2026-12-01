/**
 * npm run test:limits — checks that lockout counters (staff login, officer PIN, Staff exit)
 * are shared across servers when Redis is configured, and stay per-process in local mode.
 * Starts a small in-memory stand-in for the Upstash REST API, so no real Redis is needed.
 * Each check runs in a fresh Node process, like a separate Vercel server. Takes about 90 s.
 */
import http from "node:http";
const kv = new Map();
const exp = new Map();
const alive = (k) => { if (exp.has(k) && exp.get(k) <= Date.now()) { kv.delete(k); exp.delete(k); } return kv.has(k); };
const run = ([cmd, ...a]) => {
  cmd = cmd.toUpperCase();
  if (a[0] !== undefined) alive(a[0]);
  if (cmd === "EXISTS") return alive(a[0]) ? 1 : 0;
  if (cmd === "DEL") { const had = kv.delete(a[0]); exp.delete(a[0]); return had ? 1 : 0; }
  if (cmd === "PEXPIRE") { if (!kv.has(a[0])) return 0; if (a[2] === "NX" && exp.has(a[0])) return 0; exp.set(a[0], Date.now() + Number(a[1])); return 1; }
  if (cmd === "SET" && a[2] === "PX") { kv.set(a[0], String(a[1])); exp.set(a[0], Date.now() + Number(a[3])); return "OK"; }
  if (cmd === "GET") return kv.get(a[0]) ?? null;
  if (cmd === "SET") { kv.set(a[0], String(a[1])); exp.delete(a[0]); return "OK"; }
  if (cmd === "INCR") { const n = Number(kv.get(a[0]) ?? 0) + 1; kv.set(a[0], String(n)); return n; }
  if (cmd === "EVAL") { const [, , k1, k2, ver, val] = a; if ((kv.get(k2) ?? "0") === ver) { kv.set(k1, val); kv.set(k2, String(Number(kv.get(k2) ?? 0) + 1)); return 1; } return 0; }
  throw new Error("unsupported " + cmd);
};
const server = http.createServer((req, res) => {
  if (req.headers.authorization !== "Bearer test-token") { res.writeHead(401).end("[]"); return; }
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(JSON.parse(b).map((c) => { try { return { result: run(c) }; } catch (e) { return { error: e.message }; } })));
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const URL_ = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
const ok = (n, p) => { console.log(`${p ? "PASS" : "FAIL"}  ${n}`); if (!p) failed++; };
const env = (redis) => {
  const e = { ...process.env };
  for (const k of ["KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) delete e[k];
  return redis ? { ...e, KV_REST_API_URL: URL_, KV_REST_API_TOKEN: "test-token" } : e;
};
const run_ = (redis, ...args) =>
  new Promise((resolve, reject) => {
    import("node:child_process").then(({ execFile }) =>
      execFile("npx", ["tsx", "scripts/lib/limit-worker.ts", ...args], { env: env(redis) }, (err, out) =>
        err ? reject(err) : resolve(JSON.parse(out.trim().split("\n").at(-1)))));
  });
// --- Redis: counters shared across servers ---
ok("Redis: server A, 4 wrong logins → not locked", (await run_(true, "fail", "LOGIN", "a@x.test", "4")).every((x) => x === false));
ok("Redis: server B, 5th wrong login → locked", (await run_(true, "fail", "LOGIN", "a@x.test"))[0] === true);
ok("Redis: server C sees the login lock", (await run_(true, "locked", "LOGIN", "a@x.test"))[0] === true);
ok("Redis: other email not locked", (await run_(true, "locked", "LOGIN", "b@x.test"))[0] === false);
ok("Redis: 9 wrong PINs split over 3 servers → not locked", (await Promise.all([run_(true, "fail", "PIN", "ws-1", "3"), run_(true, "fail", "PIN", "ws-1", "3"), run_(true, "fail", "PIN", "ws-1", "3")])).flat().every((x) => !x) && (await run_(true, "locked", "PIN", "ws-1"))[0] === false);
ok("Redis: 10th wrong PIN on a 4th server → station locked everywhere", (await run_(true, "fail", "PIN", "ws-1"))[0] === true && (await run_(true, "locked", "PIN", "ws-1"))[0] === true);
(await run_(true, "fail", "STAFF_EXIT", "ws-2", "3"));
(await run_(true, "clear", "STAFF_EXIT", "ws-2"));
ok("Redis: success clears the count (3 fails, clear, 4 more → still open)", (await run_(true, "fail", "STAFF_EXIT", "ws-2", "4")).every((x) => !x));
ok("Redis: Staff exit 5th wrong code on another server → locked", (await run_(true, "fail", "STAFF_EXIT", "ws-2"))[0] === true && (await run_(true, "locked", "STAFF_EXIT", "ws-2"))[0] === true);
console.log("…waiting 61 s for the 1-minute Staff exit lock to expire");
await new Promise((r) => setTimeout(r, 61_000));
ok("Redis: Staff exit lock expires after 1 minute", (await run_(true, "locked", "STAFF_EXIT", "ws-2"))[0] === false);
ok("Redis: 15-minute PIN lock still on", (await run_(true, "locked", "PIN", "ws-1"))[0] === true);

// --- Memory (local): per process, as before ---
ok("Memory: 5 wrong logins in one server → locked", (await run_(false, "fail", "LOGIN", "m@x.test", "5")).at(-1) === true);
ok("Memory: a separate process has its own counters", (await run_(false, "locked", "LOGIN", "m@x.test"))[0] === false);

server.close();
console.log(failed ? `\n${failed} failed` : "\nAll lockout checks passed");
process.exit(failed ? 1 : 0);
