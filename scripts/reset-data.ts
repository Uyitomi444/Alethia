/** npm run reset-data: replace all data with the demo data in data/seed.json, and rebuild demo files.
 * Uses Redis if KV_REST_API_URL/TOKEN are set in the environment, otherwise data/db.json. */
import { resetFromSeed, usingRedis } from "../src/lib/data/store";

(async () => {
  const db = await resetFromSeed();
  console.log(`Demo data reset${usingRedis ? " (Redis)" : ""}: ${db.officers.length} officers, ${db.assessments.length} assessments.`);
})();
