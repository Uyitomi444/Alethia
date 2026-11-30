export type OfficerStatus =
  | "Scheduled"
  | "In progress"
  | "Awaiting review"
  | "Certified fit"
  | "Referred";

export type DeterminationType = "FIT" | "REFERRED";
export type PriorityTier = "URGENT" | "ELEVATED" | "ROUTINE";
export type RiskLevel = "low" | "moderate" | "high";

export interface OfficerAnswer {
  domain: string;
  question: string;
  answer: string;
  direction?: "positive" | "negative";
  riskLevel?: RiskLevel;
  flag?: boolean;
}

export interface AssessmentQuestion {
  id: number;
  domain: string;
  text: string;
  direction: "positive" | "negative";
  highRiskAnswer: "Yes" | "No";
  riskFlagText: {
    high: string;
    moderate: string;
  };
}

export interface OfficerRecord {
  id: string;
  sessionId: string;
  badge: string;
  name: string;
  rank: string;
  unit: string;
  agency: string;
  status: OfficerStatus;
  assignedCenter: string;
  assignedDate: string;
  stationId?: string;
  pin?: string;       // generated 6-digit access PIN
  tier?: PriorityTier;
  flagSummary?: string;
  flags?: { type: "alert" | "info" | "success"; text: string }[];
  completedAt?: string;
  submittedAt?: number;
  voiceTranscript?: string;
  audioDuration?: string;
  answers?: OfficerAnswer[];
  // Clinical sign-off:
  determination?: DeterminationType;
  clinicalNotes?: string;
  limitations?: string;
  reviewedBy?: string;
  issueDate?: string;
  expiresDate?: string;
  certNumber?: string;
}

export type HallStationStatus =
  | "Idle"
  | "PIN Entry"
  | "In Questionnaire"
  | "Voice Recording"
  | "Completed"
  | "Offline / Disconnected";

export interface HallStation {
  id: string;
  officer: string;
  svc: string;
  status: HallStationStatus;
  elapsed: string;
}

/**
 * Format all dates as "23 Nov 2027" (D Mon YYYY) everywhere
 */
export function formatDate(input?: Date | string | number | null): string {
  if (!input) return "—";
  if (typeof input === "string") {
    const trimmed = input.trim();
    // If it's already "23 Nov 2027" or "22 Jul 2026", return directly
    if (/^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    // If it has time appended like "22 Jul 2026, 07:02 WAT" or "Today, 07:02 WAT"
    if (trimmed.startsWith("Today,")) {
      const timePart = trimmed.replace("Today,", "").trim();
      return `${formatDate(new Date())}${timePart ? `, ${timePart}` : ""}`;
    }
  }

  const d = typeof input === "string" || typeof input === "number" ? new Date(input) : input;
  if (isNaN(d.getTime())) {
    return String(input);
  }

  const day = d.getDate();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * 20 Standardized Assessment Questions with Direction & Risk Flags
 */
export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: 1,
    domain: "Emotional Regulation",
    text: "I remain calm and focused when sudden operational pressure arises.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Impaired composure reported under sudden operational pressure",
      moderate: "Intermittent difficulty remaining calm under pressure",
    },
  },
  {
    id: 2,
    domain: "Emotional Regulation",
    text: "Small setbacks or minor delays on duty affect my mood for the rest of the day.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Duty mood disruption reported from minor setbacks or delays",
      moderate: "Occasional lingering negative mood from routine operational setbacks",
    },
  },
  {
    id: 3,
    domain: "Stress Recovery",
    text: "I have slept well and felt rested most nights over the past two weeks.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Severe persistent sleep deficit & unrefreshing rest reported",
      moderate: "Moderate sleep disruption reported over the past two weeks",
    },
  },
  {
    id: 4,
    domain: "Interpersonal",
    text: "I find it easy to communicate and de-escalate confrontations with members of the public.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Marked difficulty de-escalating confrontations with members of the public",
      moderate: "Occasional friction in public communication and conflict de-escalation",
    },
  },
  {
    id: 5,
    domain: "Risk Appraisal",
    text: "I am confident in my judgment and protocol adherence when drawing or handling service equipment.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Low confidence in equipment handling judgment & protocol adherence",
      moderate: "Uncertainty regarding weapon drawing criteria or service equipment protocol",
    },
  },
  {
    id: 6,
    domain: "Impulse Control",
    text: "I have felt irritable, agitated, or on-edge when provoked by aggressive individuals while on duty.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Irritability and agitation when provoked while on duty reported",
      moderate: "Occasional irritability under provocative confrontations on duty",
    },
  },
  {
    id: 7,
    domain: "Duty Readiness",
    text: "I maintain clear mental alertness and energy throughout long duty deployments.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Substantial mental fatigue and alertness loss during deployments",
      moderate: "Periodic lapses in mental alertness on extended deployments",
    },
  },
  {
    id: 8,
    domain: "Social Support",
    text: "I discuss operational stress or difficult encounters with colleagues, supervisors, or counselors.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Total reluctance to access peer, supervisory, or clinical debriefing",
      moderate: "Infrequent utilization of operational support systems",
    },
  },
  {
    id: 9,
    domain: "Stress Recovery",
    text: "I have experienced persistent tension, intrusive thoughts, or nightmares related to past duty events.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Persistent tension, intrusive thoughts, or duty-related nightmares reported",
      moderate: "Occasional duty-related intrusive memories or sleep disturbances",
    },
  },
  {
    id: 10,
    domain: "Authority & Ethics",
    text: "I strictly comply with official firearms safety rules, storage mandates, and weapon discharge directives.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "CRITICAL: Non-compliance with firearms safety, storage, or discharge rules reported",
      moderate: "Ambivalence regarding strict adherence to firearms safety procedures",
    },
  },
  {
    id: 11,
    domain: "Emotional Regulation",
    text: "I occasionally feel overwhelmed by operational demands or unpredictable shifts.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Frequent overwhelm reported from operational demands and unpredictable shifts",
      moderate: "Occasional sense of overwhelm during high operational tempo",
    },
  },
  {
    id: 12,
    domain: "Stress Recovery",
    text: "I am capable of disconnecting mentally and recovering once my shift has ended.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Inability to mentally disconnect and achieve post-shift psychological recovery",
      moderate: "Difficulty detaching from shift stress after return home",
    },
  },
  {
    id: 13,
    domain: "Substance Risk",
    text: "I have consumed alcohol or used sedatives to cope with operational exhaustion or sleep difficulties.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Substance use to cope reported (alcohol/sedatives for stress/sleep)",
      moderate: "Occasional reliance on alcohol or sedatives to manage duty strain",
    },
  },
  {
    id: 14,
    domain: "Interpersonal",
    text: "I treat colleagues and citizens fairly, regardless of their attitude or verbal hostility.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Impaired professional impartiality when responding to verbal hostility",
      moderate: "Vulnerability to reactive bias when confronted with citizen hostility",
    },
  },
  {
    id: 15,
    domain: "Stress Recovery",
    text: "I find myself replaying high-stress operational confrontations long after returning home.",
    direction: "negative",
    highRiskAnswer: "Yes",
    riskFlagText: {
      high: "Rumination: Replaying operational confrontations long after shift conclusion",
      moderate: "Occasional perseveration on stressful duty encounters",
    },
  },
  {
    id: 16,
    domain: "Insight & Health",
    text: "I am comfortable seeking medical or psychological support if I feel unready for armed deployment.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Resistance to disclosing unreadiness or seeking psychological consultation",
      moderate: "Hesitancy to voluntarily seek medical or mental health evaluation",
    },
  },
  {
    id: 17,
    domain: "Judgment",
    text: "My judgment remains objective and unclouded even during intense verbal provocations.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Vulnerability to judgment clouding under verbal provocation",
      moderate: "Subjective strain in maintaining objectivity during heated verbal exchanges",
    },
  },
  {
    id: 18,
    domain: "Duty Readiness",
    text: "I maintain regular physical stamina and do not experience sudden episodes of dizziness or fatigue on duty.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Somatic distress reported: dizziness, acute fatigue, or reduced stamina on duty",
      moderate: "Intermittent physical stamina dips or lightheadedness on operational duty",
    },
  },
  {
    id: 19,
    domain: "Authority & Ethics",
    text: "I report equipment discrepancies, procedural errors, or safety breaches without hesitation.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "Reluctance to report procedural breaches, equipment faults, or safety errors",
      moderate: "Hesitation regarding immediate disclosure of minor safety discrepancies",
    },
  },
  {
    id: 20,
    domain: "Duty Readiness",
    text: "I feel ready, focused, and psychologically fit to carry out active operational duty.",
    direction: "positive",
    highRiskAnswer: "No",
    riskFlagText: {
      high: "CRITICAL: Officer self-reports NOT ready or psychologically fit for operational duty",
      moderate: "Ambivalence regarding complete psychological fitness for active armed duty",
    },
  },
];

/**
 * Evaluates raw answers, computes risk per question, paired consistency index,
 * auto-generates flags, and determines case priority tier.
 */
export function evaluateAssessment(rawAnswers: { question: string; answer: string; domain?: string }[]) {
  let highRiskCount = 0;
  let moderateRiskCount = 0;
  const scoredAnswers: OfficerAnswer[] = [];
  const flags: { type: "alert" | "info" | "success"; text: string }[] = [];

  rawAnswers.forEach((ans, idx) => {
    const q =
      ASSESSMENT_QUESTIONS.find((item) => item.text === ans.question || item.id === idx + 1) ||
      ASSESSMENT_QUESTIONS[idx] || {
        id: idx + 1,
        domain: ans.domain || "Duty Readiness",
        text: ans.question,
        direction: "positive" as const,
        highRiskAnswer: "No" as const,
        riskFlagText: { high: "Elevated risk indicator reported", moderate: "Moderate risk indicator noted" },
      };

    let riskLevel: RiskLevel = "low";
    if (q.direction === "negative") {
      if (ans.answer === "Yes") riskLevel = "high";
      else if (ans.answer === "Sometimes") riskLevel = "moderate";
      else riskLevel = "low";
    } else {
      if (ans.answer === "No") riskLevel = "high";
      else if (ans.answer === "Sometimes") riskLevel = "moderate";
      else riskLevel = "low";
    }

    if (riskLevel === "high") {
      highRiskCount++;
      flags.push({ type: "alert", text: q.riskFlagText.high });
    } else if (riskLevel === "moderate") {
      moderateRiskCount++;
      flags.push({ type: "info", text: q.riskFlagText.moderate });
    }

    scoredAnswers.push({
      domain: q.domain,
      question: q.text,
      answer: ans.answer,
      direction: q.direction,
      riskLevel,
      flag: riskLevel !== "low",
    });
  });

  // Calculate Consistency Index from paired opposite questions:
  // Pair 1: Q1 (Pos) vs Q11 (Neg)
  // Pair 2: Q3 (Pos) vs Q9 (Neg)
  // Pair 3: Q4 (Pos) vs Q6 (Neg)
  // Pair 4: Q12 (Pos) vs Q15 (Neg)
  const getAnswerForQ = (id: number): string | undefined => {
    const qObj = ASSESSMENT_QUESTIONS.find((item) => item.id === id);
    if (!qObj) return undefined;
    const match = scoredAnswers.find((a) => a.question === qObj.text);
    return match?.answer;
  };

  const pairs: [number, number][] = [
    [1, 11],
    [3, 9],
    [4, 6],
    [12, 15],
  ];

  let pairScoreTotal = 0;
  let evaluatedPairs = 0;

  pairs.forEach(([posId, negId]) => {
    const posAns = getAnswerForQ(posId);
    const negAns = getAnswerForQ(negId);
    if (posAns && negAns) {
      evaluatedPairs++;
      // Full consistency: Pos=Yes & Neg=No, or Pos=No & Neg=Yes
      if ((posAns === "Yes" && negAns === "No") || (posAns === "No" && negAns === "Yes")) {
        pairScoreTotal += 1.0;
      } else if (posAns === "Sometimes" || negAns === "Sometimes") {
        pairScoreTotal += 0.8;
      } else {
        // Direct contradiction: Pos=Yes & Neg=Yes, or Pos=No & Neg=No
        pairScoreTotal += 0.2;
      }
    }
  });

  const consistencyPct = evaluatedPairs > 0 ? Math.round((pairScoreTotal / evaluatedPairs) * 100) : 95;

  // Consistency Index Flag
  flags.unshift({
    type: consistencyPct >= 75 ? "success" : "alert",
    text: `Consistency Index: ${consistencyPct}% (${
      consistencyPct >= 85
        ? "High validity self-report pattern"
        : consistencyPct >= 70
        ? "Moderate validity self-report pattern"
        : "Elevated response discrepancy flagged"
    })`,
  });

  if (highRiskCount === 0 && moderateRiskCount === 0) {
    flags.push({
      type: "success",
      text: "Clean psychometric floor · Fully compliant profile across all domains.",
    });
  }

  // Determine Case Priority Tier from score
  const totalScore = highRiskCount * 3 + moderateRiskCount * 1;
  let tier: PriorityTier = "ROUTINE";
  let flagSummary = "Clean psychometric floor · Routine clinical review";

  // Critical triggers: Q13 (Substance), Q10 (Firearms), Q20 (Unfit for duty)
  const q13Ans = getAnswerForQ(13);
  const q10Ans = getAnswerForQ(10);
  const q20Ans = getAnswerForQ(20);
  const isCriticalTriggered = q13Ans === "Yes" || q10Ans === "No" || q20Ans === "No";

  if (highRiskCount >= 2 || totalScore >= 5 || isCriticalTriggered) {
    tier = "URGENT";
    flagSummary = `${highRiskCount} High-risk indicator(s) flagged · Urgent clinical consultation required`;
  } else if (highRiskCount >= 1 || moderateRiskCount >= 2 || totalScore >= 2) {
    tier = "ELEVATED";
    flagSummary = `${highRiskCount + moderateRiskCount} Risk indicator(s) noted · Elevated review priority`;
  }

  return {
    scoredAnswers,
    flags,
    tier,
    flagSummary,
    consistencyPct,
    highRiskCount,
    moderateRiskCount,
    totalScore,
  };
}


const WAT_OFFSET_MS = 60 * 60 * 1000; // West Africa Time = UTC+1, no DST

/** "24 Nov 2026, 15:04 WAT" — independent of the viewer's timezone. */
export function formatDateTimeWAT(input?: Date | string | number | null): string {
  if (!input) return "—";
  const d = new Date(input);
  if (isNaN(d.getTime())) return "—";
  const w = new Date(d.getTime() + WAT_OFFSET_MS);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const hh = String(w.getUTCHours()).padStart(2, "0");
  const mm = String(w.getUTCMinutes()).padStart(2, "0");
  return `${w.getUTCDate()} ${months[w.getUTCMonth()]} ${w.getUTCFullYear()}, ${hh}:${mm} WAT`;
}

/** Value for <input type="datetime-local"> expressed in WAT wall-clock time. */
export function watLocalInput(d: Date): string {
  return new Date(d.getTime() + WAT_OFFSET_MS).toISOString().slice(0, 16);
}
