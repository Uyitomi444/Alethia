/**
 * Builds data/seed.json (demo data). Run: npx tsx scripts/build-seed.ts
 * Dates are written for SEED_BASE_DATE; `npm run reset-data` moves them so "today" is the real today.
 */
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "../src/lib/password";
import { ASSESSMENT_QUESTIONS } from "../src/lib/assessment";
import type { Db, Assessment, Answer, VoiceRecording } from "../src/lib/data/store";

const SEED_BASE_DATE = "2026-12-01";
const at = (dayOffset: number, hhmmWat: string) => {
  const [h, m] = hhmmWat.split(":").map(Number);
  const d = new Date(`${SEED_BASE_DATE}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCHours(h - 1, m); // WAT = UTC+1
  return d.toISOString();
};

const questions = ASSESSMENT_QUESTIONS.map((q) => ({ id: q.id, domain: q.domain, text: q.text, direction: q.direction }));
const voicePrompts = [
  { id: 1, text: "Say your full name and your service number." },
  { id: 2, text: "Tell us about a hard day at work. How did you cope?" },
  { id: 3, text: "How have you been sleeping this month?" },
];

const healthy = (qid: number) => (questions.find((q) => q.id === qid)!.direction === "positive" ? "Yes" : "No");
const risky = (qid: number) => (qid % 3 === 0 ? "Sometimes" : healthy(qid) === "Yes" ? "No" : "Yes");

const officers = [
  ["off-1", "Chinedu Okafor", "NPF/2019/04412", "Inspector"],
  ["off-2", "Aisha Bello", "NPF/2020/07731", "Sergeant"],
  ["off-3", "Tunde Adeyemi", "NPF/2017/02219", "ASP"],
  ["off-4", "Ngozi Eze", "NPF/2021/09105", "Corporal"],
  ["off-5", "Ibrahim Musa", "NPF/2016/01187", "Inspector"],
  ["off-6", "Funke Ajayi", "NPF/2018/03364", "Sergeant"],
  ["off-7", "Emeka Nwosu", "NPF/2015/00952", "DSP"],
  ["off-8", "Halima Sani", "NPF/2022/10478", "Constable"],
].map(([id, fullName, serviceNumber, rank]) => ({
  id, agencyId: "agency-1", fullName, serviceNumber, rank, photoUrl: null, createdAt: at(-30, "10:00"),
}));

const base = (id: string, officerId: string, centerId: string, scheduledFor: string): Assessment => ({
  id, officerId, centerId, workstationId: null, scheduledFor, status: "scheduled", pin: null,
  checkedInAt: null, consentedAt: null, startedAt: null, submittedAt: null, photoFile: null,
});

const assessments: Assessment[] = [
  base("as-1", "off-1", "center-1", at(0, "09:00")),
  base("as-2", "off-2", "center-1", at(0, "10:30")),
  { ...base("as-3", "off-3", "center-1", at(0, "08:30")), status: "checked_in", pin: "482913", checkedInAt: at(0, "08:25") },
  { ...base("as-4", "off-4", "center-1", at(0, "08:00")), status: "in_progress", pin: "715204", workstationId: "ws-2",
    checkedInAt: at(0, "07:55"), consentedAt: at(0, "08:02"), startedAt: at(0, "08:02") },
  { ...base("as-5", "off-5", "center-1", at(-1, "09:00")), status: "submitted", pin: null, checkedInAt: at(-1, "08:50"),
    consentedAt: at(-1, "09:01"), startedAt: at(-1, "09:01"), submittedAt: at(-1, "09:40") },
  { ...base("as-6", "off-6", "center-2", at(-1, "11:00")), status: "submitted", pin: null, checkedInAt: at(-1, "10:50"),
    consentedAt: at(-1, "11:01"), startedAt: at(-1, "11:01"), submittedAt: at(-1, "11:45") },
  { ...base("as-7", "off-7", "center-1", at(-7, "09:00")), status: "reviewed", pin: null, checkedInAt: at(-7, "08:50"),
    consentedAt: at(-7, "09:01"), startedAt: at(-7, "09:01"), submittedAt: at(-7, "09:35") },
  { ...base("as-8", "off-8", "center-2", at(-6, "10:00")), status: "reviewed", pin: null, checkedInAt: at(-6, "09:50"),
    consentedAt: at(-6, "10:01"), startedAt: at(-6, "10:01"), submittedAt: at(-6, "10:42") },
];

const answers: Answer[] = [];
const voiceRecordings: VoiceRecording[] = [];
const fill = (assessmentId: string, pick: (qid: number) => string, count: number, when: string, withVoice: boolean) => {
  for (const q of questions.slice(0, count)) {
    answers.push({ id: `${assessmentId}-a${q.id}`, assessmentId, questionId: q.id, answer: pick(q.id), createdAt: when });
  }
  if (withVoice) {
    for (const p of voicePrompts) {
      voiceRecordings.push({
        id: `${assessmentId}-v${p.id}`, assessmentId, promptId: p.id, prompt: p.text,
        fileUrl: `/api/files/voice/${assessmentId}-v${p.id}.wav`, durationSec: 1, createdAt: when,
      });
    }
  }
};
fill("as-4", healthy, 8, at(0, "08:10"), false);
fill("as-5", healthy, 20, at(-1, "09:30"), true);
fill("as-6", risky, 20, at(-1, "11:30"), true);
fill("as-7", healthy, 20, at(-7, "09:30"), true);
fill("as-8", risky, 20, at(-6, "10:30"), true);

const db: Db = {
  meta: { seedBaseDate: SEED_BASE_DATE },
  users: [
    { id: "user-agency", email: "agency.test@alethia.test", passwordHash: hashPassword("TestAgency#2026"), role: "agency", name: "Kemi Lawal", agencyId: "agency-1" },
    { id: "user-proctor", email: "proctor.test@alethia.test", passwordHash: hashPassword("TestProctor#2026"), role: "proctor", name: "Bayo Ogun", centerId: "center-1" },
    { id: "user-psych", email: "psych.test@alethia.test", passwordHash: hashPassword("TestPsych#2026"), role: "psychiatrist", name: "Dr. Amaka Obi", license: "MDCN/R/45120" },
  ],
  agencies: [{ id: "agency-1", name: "Lagos State Police Command" }],
  centers: [
    { id: "center-1", name: "Ikeja CBT Centre", address: "12 Obafemi Awolowo Way, Ikeja, Lagos" },
    { id: "center-2", name: "Yaba CBT Centre", address: "5 Herbert Macaulay Way, Yaba, Lagos" },
  ],
  officers,
  workstations: [
    { id: "ws-1", centerId: "center-1", label: "WS-01", registrationToken: null, lastSeenAt: null },
    { id: "ws-2", centerId: "center-1", label: "WS-02", registrationToken: null, lastSeenAt: null },
  ],
  assessments,
  answers,
  voiceRecordings,
  determinations: [
    { id: "det-7", assessmentId: "as-7", psychiatristId: "user-psych", result: "fit", notes: "No concerns. Fit for full duty.", signedAt: at(-6, "14:00"), certificateNumber: "ALT-2026-7C1A" },
    { id: "det-8", assessmentId: "as-8", psychiatristId: "user-psych", result: "unfit", notes: "Refer for clinical interview. Sleep and anger answers flagged.", signedAt: at(-5, "15:00"), certificateNumber: null },
  ],
  auditLog: [],
  sessions: [],
  questions,
  voicePrompts,
};

fs.writeFileSync(path.join(process.cwd(), "data", "seed.json"), JSON.stringify(db, null, 2) + "\n");
console.log(`Wrote data/seed.json: ${officers.length} officers, ${assessments.length} assessments, ${questions.length} questions.`);
