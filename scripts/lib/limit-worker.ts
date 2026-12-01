// One "server": runs an action against the shared limiter and prints the result as JSON.
import { LOGIN, PIN, STAFF_EXIT, isLocked, recordFail, clearFails, type Limit } from "../../src/lib/limits";
const L: Record<string, Limit> = { LOGIN, PIN, STAFF_EXIT };
const [op, name, id, times = "1"] = process.argv.slice(2);
(async () => {
  const out: unknown[] = [];
  for (let i = 0; i < Number(times); i++) {
    if (op === "fail") out.push(await recordFail(L[name], id));
    if (op === "locked") out.push(await isLocked(L[name], id));
    if (op === "clear") out.push(await clearFails(L[name], id));
  }
  console.log(JSON.stringify(out));
})();
