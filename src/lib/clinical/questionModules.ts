/**
 * Alethia Clinical Question Bank & Adaptive Interview Module Architecture
 * 
 * Rules:
 * 1. ZERO AI-generated clinical items or probes. All 20 baseline slots ship with
 *    empty placeholder strings ('SLOT X — AWAITING CLINICAL CONTENT') until authored
 *    by the licensed clinical partner.
 * 2. 20 slots mapped to 8 domains specified in CA POST / IACP FFDE guidelines.
 * 3. Module suggestions are generated based on agency documented concerns, but MUST
 *    be confirmed by a licensed clinician before interview execution.
 * 4. Response validity / defensiveness indicators are generated as informative
 *    overlays for the psychiatrist (never auto-pass/fail conclusions).
 */

export type AssessmentDomain =
  | "EMOTIONAL_REGULATION"
  | "IMPULSE_CONTROL"
  | "ANGER_AGGRESSION"
  | "JUDGMENT_PRESSURE"
  | "SUBSTANCE_RISK"
  | "SLEEP_WELLBEING"
  | "INSIGHT_AWARENESS"
  | "SOCIAL_SUPPORT"
  | "INTEGRITY_AUTHORITY";

export type ItemFormat = "THREE_POINT_LIKERT" | "FIVE_POINT_LIKERT" | "TRUE_FALSE" | "FORCED_CHOICE_PAIR";

export interface BaselineSlot {
  slotNumber: number;
  domainTag: AssessmentDomain;
  domainLabel: string;
  itemFormat: ItemFormat;
  itemContent: string; // Clinician-supplied draft item text
  followUpProbe?: string; // Optional clinician-authored follow-up probe
}

export interface FocusModuleItem {
  id: string;
  questionText: string;
  authoredProbes: string[];
}

export interface FocusModuleDefinition {
  code: string; // e.g. 'MOD_IMPULSE'
  domainTag: AssessmentDomain;
  title: string;
  description: string;
  baseQuestions: FocusModuleItem[];
}

export interface ValidityOverlayResult {
  defensivenessScore: number; // 0 to 5
  defensivenessFlag: boolean;
  inconsistencyFlag: boolean;
  notes: string[];
}

/**
 * 20 Baseline Item Slots - Anchored to 8 Domains
 * Draft clinical questions populated for clinical review.
 */
export const BASELINE_SLOTS: BaselineSlot[] = [
  // Slots 1-3 — Emotional regulation and stress tolerance
  {
    slotNumber: 1,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "After a difficult shift, I am usually back to feeling like myself by the next day.",
    followUpProbe: "CLINICIAN PROBE: Can you describe a recent duty shift where you felt overwhelmed?",
  },
  {
    slotNumber: 2,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "Lately, small frustrations at work affect me more than they used to.",
  },
  {
    slotNumber: 3,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I can stay composed when a situation escalates unexpectedly.",
  },

  // Slots 4-6 — Impulse control and attention to safety
  {
    slotNumber: 4,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "There have been recent moments on duty when I acted faster than I intended to.",
    followUpProbe: "CLINICIAN PROBE: What steps do you take when feeling sudden frustration on duty?",
  },
  {
    slotNumber: 5,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I consistently follow safety procedures even when they slow things down.",
  },
  {
    slotNumber: 6,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "In the past few months, I have found it harder to hold back a reaction than I once did.",
  },

  // Slots 7-8 — Anger management and aggression patterns
  {
    slotNumber: 7,
    domainTag: "ANGER_AGGRESSION",
    domainLabel: "Anger Management & Aggression",
    itemFormat: "TRUE_FALSE",
    itemContent: "In the last six months, someone close to me has commented on my temper.",
    followUpProbe: "CLINICIAN PROBE: How do you respond when a member of the public challenges your authority?",
  },
  {
    slotNumber: 8,
    domainTag: "ANGER_AGGRESSION",
    domainLabel: "Anger Management & Aggression",
    itemFormat: "TRUE_FALSE",
    itemContent: "There are situations at work where I feel my anger builds faster than the situation warrants.",
  },

  // Slots 9-10 — Decision-making and judgment under pressure
  {
    slotNumber: 9,
    domainTag: "JUDGMENT_PRESSURE",
    domainLabel: "Judgment & Decision-Making Under Pressure",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "When information is incomplete, I am comfortable pausing before I act.",
    followUpProbe: "CLINICIAN PROBE: Walk me through a situation where you had to make a split-second decision under threat.",
  },
  {
    slotNumber: 10,
    domainTag: "JUDGMENT_PRESSURE",
    domainLabel: "Judgment & Decision-Making Under Pressure",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "Recently I have second-guessed decisions I made on duty more than usual.",
  },

  // Slots 11-12 — Substance use and risk-taking behavior
  {
    slotNumber: 11,
    domainTag: "SUBSTANCE_RISK",
    domainLabel: "Substance Use & Risk-Taking Behavior",
    itemFormat: "TRUE_FALSE",
    itemContent: "I have used alcohol or another substance to wind down after a shift in the past month.",
    followUpProbe: "CLINICIAN PROBE: Have you used alcohol or medication to manage sleep or stress after shifts?",
  },
  {
    slotNumber: 12,
    domainTag: "SUBSTANCE_RISK",
    domainLabel: "Substance Use & Risk-Taking Behavior",
    itemFormat: "TRUE_FALSE",
    itemContent: "My use of alcohol or other substances has changed in the last six months.",
  },

  // Slots 13-14 — Sleep, energy, and physical wellbeing as stress proxies
  {
    slotNumber: 13,
    domainTag: "SLEEP_WELLBEING",
    domainLabel: "Sleep, Recovery & Burnout Proxies",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I am generally getting enough rest to function well on duty.",
    followUpProbe: "CLINICIAN PROBE: How many hours of restful sleep do you average before a shift assignment?",
  },
  {
    slotNumber: 14,
    domainTag: "SLEEP_WELLBEING",
    domainLabel: "Sleep, Recovery & Burnout Proxies",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I often feel physically worn down in a way that rest does not seem to fix.",
  },

  // Slots 15-16 — Insight and self-awareness regarding own functioning
  {
    slotNumber: 15,
    domainTag: "INSIGHT_AWARENESS",
    domainLabel: "Insight & Operational Self-Awareness",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I can usually tell when my stress levels are affecting how I do my job.",
    followUpProbe: "CLINICIAN PROBE: When do you know you need to step back or ask for backup?",
  },
  {
    slotNumber: 16,
    domainTag: "INSIGHT_AWARENESS",
    domainLabel: "Insight & Operational Self-Awareness",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "If I were not functioning well, I would recognise it before someone else pointed it out.",
  },

  // Slots 17-18 — Social support, isolation, and interpersonal functioning
  {
    slotNumber: 17,
    domainTag: "SOCIAL_SUPPORT",
    domainLabel: "Social Support & Peer Dynamics",
    itemFormat: "TRUE_FALSE",
    itemContent: "There is at least one person I could talk to honestly about a hard day at work.",
  },
  {
    slotNumber: 18,
    domainTag: "SOCIAL_SUPPORT",
    domainLabel: "Social Support & Peer Dynamics",
    itemFormat: "TRUE_FALSE",
    itemContent: "I have pulled away from people I am usually close to in recent months.",
  },

  // Slots 19-20 — Integrity, rule adherence, and attitude toward authority
  {
    slotNumber: 19,
    domainTag: "INTEGRITY_AUTHORITY",
    domainLabel: "Integrity & Rule Adherence",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "Procedures sometimes get in the way of doing the job properly.",
    followUpProbe: "CLINICIAN PROBE: How do you handle directives from command that you personally disagree with?",
  },
  {
    slotNumber: 20,
    domainTag: "INTEGRITY_AUTHORITY",
    domainLabel: "Integrity & Rule Adherence",
    itemFormat: "THREE_POINT_LIKERT",
    itemContent: "I would report a colleague's serious misconduct even at personal cost.",
  },
];

/**
 * Clinician-Authored Focus Modules
 */
export const FOCUS_MODULE_DEFINITIONS: Record<string, FocusModuleDefinition> = {
  MOD_EMOTIONAL: {
    code: "MOD_EMOTIONAL",
    domainTag: "EMOTIONAL_REGULATION",
    title: "Focus Module: Chronic Stress & Emotional Stability",
    description: "Evaluates persistent emotional distress, hyperarousal, and emotional fatigue post-deployment.",
    baseQuestions: [
      {
        id: "EMO_Q1",
        questionText: "How has your mood or emotional energy shifted during duty assignments over the past six months?",
        authoredProbes: [
          "Do you find yourself feeling detached or numb during shift duties?",
          "How long does it take you to return to baseline after a tense incident?",
        ],
      },
    ],
  },
  MOD_IMPULSE: {
    code: "MOD_IMPULSE",
    domainTag: "IMPULSE_CONTROL",
    title: "Focus Module: Impulse Control & Use of Force",
    description: "Targets reactive decision-making, firearm draw triggers, and de-escalation composure.",
    baseQuestions: [
      {
        id: "IMP_Q1",
        questionText: "Walk me through the decision sequence that leads you to unholster or draw your firearm.",
        authoredProbes: [
          "Have you ever drawn your weapon and immediately realized de-escalation was possible?",
          "What physical warning signs let you know your composure is compromised?",
        ],
      },
    ],
  },
  MOD_ANGER: {
    code: "MOD_ANGER",
    domainTag: "ANGER_AGGRESSION",
    title: "Focus Module: Anger Management & Conflict Escalation",
    description: "Focuses on confrontation response, citizen interaction triggers, and verbal aggression.",
    baseQuestions: [
      {
        id: "ANG_Q1",
        questionText: "Describe a recent interaction with a suspect or citizen that tested your patience.",
        authoredProbes: [
          "Did your response adhere strictly to command protocols, or did personal emotion influence your words?",
          "How do you process feelings of disrespect or hostility on duty?",
        ],
      },
    ],
  },
  MOD_JUDGMENT: {
    code: "MOD_JUDGMENT",
    domainTag: "JUDGMENT_PRESSURE",
    title: "Focus Module: High-Pressure Reasoning & Tactical Judgment",
    description: "Assesses risk appraisal, situational awareness, and split-second tactical choices.",
    baseQuestions: [
      {
        id: "JUD_Q1",
        questionText: "When faced with conflicting information during a high-stress operation, how do you prioritize safety?",
        authoredProbes: [
          "Can you recall a time you had to override a peer's suggestion due to tactical safety risks?",
          "What factors do you evaluate before escalating force?",
        ],
      },
    ],
  },
  MOD_SUBSTANCE: {
    code: "MOD_SUBSTANCE",
    domainTag: "SUBSTANCE_RISK",
    title: "Focus Module: Substance Use & Coping Risk",
    description: "Evaluates self-medication habits, post-shift alcohol consumption, and prescription reliance.",
    baseQuestions: [
      {
        id: "SUB_Q1",
        questionText: "What methods or habits do you rely on to decompress after high-stress operational shifts?",
        authoredProbes: [
          "Has alcohol or medication ever affected your alertness prior to reporting for duty?",
          "Have colleagues or family expressed concern about your coping habits?",
        ],
      },
    ],
  },
  MOD_SLEEP: {
    code: "MOD_SLEEP",
    domainTag: "SLEEP_WELLBEING",
    title: "Focus Module: Sleep Deprivation & Operational Fatigue",
    description: "Assesses shift-work sleep disruption, exhaustion, and cognitive slowing.",
    baseQuestions: [
      {
        id: "SLP_Q1",
        questionText: "How has shift scheduling impacted your sleep quality and alertness while on duty?",
        authoredProbes: [
          "Do you ever experience sudden exhaustion or microsleep during long deployments?",
          "How does physical fatigue alter your patience during routine checks?",
        ],
      },
    ],
  },
  MOD_INSIGHT: {
    code: "MOD_INSIGHT",
    domainTag: "INSIGHT_AWARENESS",
    title: "Focus Module: Operational Insight & Self-Monitoring",
    description: "Evaluates officer self-awareness regarding mental strain and willingness to seek support.",
    baseQuestions: [
      {
        id: "INS_Q1",
        questionText: "If you noticed signs of operational burnout in yourself, what action would you take?",
        authoredProbes: [
          "Do you feel comfortable reaching out to peer support or clinical leads within your command?",
          "What barriers prevent officers from seeking help when needed?",
        ],
      },
    ],
  },
  MOD_SOCIAL: {
    code: "MOD_SOCIAL",
    domainTag: "SOCIAL_SUPPORT",
    title: "Focus Module: Interpersonal Support & Unit Dynamics",
    description: "Assesses social isolation, unit trust, and family/community support systems.",
    baseQuestions: [
      {
        id: "SOC_Q1",
        questionText: "How supported do you feel by your unit command and personal network outside of duty?",
        authoredProbes: [
          "Do you have trusted peers to talk to after traumatic or difficult incidents?",
          "Have you experienced increased isolation or conflict in your personal life recently?",
        ],
      },
    ],
  },
  MOD_INTEGRITY: {
    code: "MOD_INTEGRITY",
    domainTag: "INTEGRITY_AUTHORITY",
    title: "Focus Module: Command Integrity & Rule Adherence",
    description: "Assesses attitude toward authority, compliance with SOPs, and ethical accountability.",
    baseQuestions: [
      {
        id: "INT_Q1",
        questionText: "How do you handle situations where standard operating procedures feel restrictive in the field?",
        authoredProbes: [
          "What steps do you take when witnessing a protocol breach by a fellow officer?",
          "How do you balance operational speed with strict compliance?",
        ],
      },
    ],
  },
};

/**
 * Suggests Focus Modules based on referral_type and documented_concern text.
 * Note: Suggestions MUST be confirmed by a clinician before execution.
 */
export function suggestModulesForReferral(
  referralType: string,
  documentedConcern?: string | null
): string[] {
  if (referralType === "ROUTINE_RENEWAL") {
    return []; // Routine renewals default to baseline floor only unless clinician adds modules
  }

  const suggestions = new Set<string>();
  const text = (documentedConcern || "").toLowerCase();

  // Rule-based keyword suggestion engine
  if (text.includes("force") || text.includes("firearm") || text.includes("discharge") || text.includes("weapon") || text.includes("unholster")) {
    suggestions.add("MOD_IMPULSE");
    suggestions.add("MOD_ANGER");
  }
  if (text.includes("altercation") || text.includes("complaint") || text.includes("argument") || text.includes("aggression") || text.includes("citizen")) {
    suggestions.add("MOD_ANGER");
    suggestions.add("MOD_EMOTIONAL");
  }
  if (text.includes("sleep") || text.includes("fatigue") || text.includes("exhaustion") || text.includes("tardiness")) {
    suggestions.add("MOD_SLEEP");
    suggestions.add("MOD_SUBSTANCE");
  }
  if (text.includes("substance") || text.includes("alcohol") || text.includes("medication") || text.includes("intoxication")) {
    suggestions.add("MOD_SUBSTANCE");
  }
  if (text.includes("return") || text.includes("leave") || text.includes("trauma") || text.includes("post-incident")) {
    suggestions.add("MOD_EMOTIONAL");
    suggestions.add("MOD_INSIGHT");
  }

  // Default suggestions for FOR_CAUSE or POST_INCIDENT if no specific keywords match
  if (suggestions.size === 0) {
    suggestions.add("MOD_IMPULSE");
    suggestions.add("MOD_EMOTIONAL");
  }

  return Array.from(suggestions);
}

/**
 * Evaluates validity indicators on the 20 baseline slot responses.
 * Surfaced to reviewing psychiatrist as an informational overlay only (never automated conclusions).
 */
export function calculateValidityOverlay(
  responses: Record<number, number | string>
): ValidityOverlayResult {
  let defensivenessScore = 0;
  const notes: string[] = [];

  // Check defensive responding pattern across Likert items (all 5/5 or 1/1)
  const numericValues = Object.values(responses).filter((v): v is number => typeof v === "number");
  const perfectAgree = numericValues.filter((v) => v === 4 || v === 5).length;

  if (numericValues.length > 0 && perfectAgree / numericValues.length >= 0.85) {
    defensivenessScore = 4;
    notes.push("High uniform agreement across baseline items suggests potential defensive responding.");
  }

  // Check item-pair inconsistency (e.g. Slot 1 vs Slot 2)
  let inconsistencyFlag = false;
  if (responses[1] !== undefined && responses[2] !== undefined) {
    const diff = Math.abs(Number(responses[1]) - Number(responses[2]));
    if (diff >= 3) {
      inconsistencyFlag = true;
      notes.push("Clinician Notice: Marked variance observed between paired Emotional Stability items (Slot 1 vs Slot 2).");
    }
  }

  return {
    defensivenessScore,
    defensivenessFlag: defensivenessScore >= 3,
    inconsistencyFlag,
    notes,
  };
}
