/** npm run reset-data: replace data/db.json with the demo data in data/seed.json, and rebuild demo files. */
import fs from "node:fs";
import path from "node:path";
import { resetFromSeed, saveFile, UPLOAD_DIR } from "../src/lib/data/store";
import { certificatePdf, demoWav } from "../src/lib/documents";
import { formatDateTimeWAT } from "../src/lib/assessment";

fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
const db = resetFromSeed();

for (const v of db.voiceRecordings) {
  saveFile("voice", path.basename(v.fileUrl), demoWav(300 + v.promptId * 80));
}
for (const d of db.determinations) {
  if (!d.certificateNumber) continue;
  const a = db.assessments.find((x) => x.id === d.assessmentId)!;
  const o = db.officers.find((x) => x.id === a.officerId)!;
  const psych = db.users.find((u) => u.id === d.psychiatristId)!;
  const valid = new Date(d.signedAt);
  valid.setFullYear(valid.getFullYear() + 1);
  saveFile("certificates", `${d.certificateNumber}.pdf`, certificatePdf({
    certificateNumber: d.certificateNumber, officerName: o.fullName, serviceNumber: o.serviceNumber, rank: o.rank,
    agency: db.agencies.find((g) => g.id === o.agencyId)!.name, center: db.centers.find((c) => c.id === a.centerId)!.name,
    psychiatrist: psych.name, license: psych.license, signedAt: formatDateTimeWAT(d.signedAt), validUntil: formatDateTimeWAT(valid),
  }));
}
console.log(`Demo data reset: ${db.officers.length} officers, ${db.assessments.length} assessments. Files in data/uploads/.`);
