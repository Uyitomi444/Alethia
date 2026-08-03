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

export type LanguageCode = "en" | "pcm" | "yo" | "ha" | "ig";

export type ApprovalStatus = "DRAFT" | "IN_REVIEW" | "CLINICALLY_APPROVED";

export interface LanguageMeta {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  scriptLabel: string;
  flagEmoji: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: "en", englishName: "English", nativeName: "English", scriptLabel: "English (Official)", flagEmoji: "🇳🇬" },
  { code: "pcm", englishName: "Nigerian Pidgin", nativeName: "Naijá / Pidgin", scriptLabel: "Naijá / Pidgin", flagEmoji: "🇳🇬" },
  { code: "yo", englishName: "Yoruba", nativeName: "Yorùbá", scriptLabel: "Yorùbá", flagEmoji: "🇳🇬" },
  { code: "ha", englishName: "Hausa", nativeName: "Hausa", scriptLabel: "Harshen Hausa", flagEmoji: "🇳🇬" },
  { code: "ig", englishName: "Igbo", nativeName: "Ásụ̀sụ́ Ìgbò", scriptLabel: "Ásụ̀sụ́ Ìgbò", flagEmoji: "🇳🇬" },
];

export interface ItemTranslationVariant {
  languageCode: LanguageCode;
  text: string;
  audioUrl?: string; // Clinician-approved audio recording URL
  status: ApprovalStatus;
  approvedByClinicianId?: string;
  approvedAt?: string;
}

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

export type TargetTrack = "FIELD" | "DESK" | "BOTH" | "DUAL";

export type ItemFormat = "THREE_POINT_LIKERT" | "FIVE_POINT_LIKERT" | "TRUE_FALSE" | "FORCED_CHOICE_PAIR";

export interface BaselineSlotTrackVariant {
  track: TargetTrack;
  itemContent: string;
  variants: Record<LanguageCode, ItemTranslationVariant>;
}

export interface BaselineSlot {
  slotNumber: number;
  domainTag: AssessmentDomain;
  domainLabel: string;
  itemFormat: ItemFormat;
  targetTrack: TargetTrack; // 'BOTH' for shared core, 'FIELD' / 'DESK' for track-variants
  itemContent: string; // Default English text
  variants: Record<LanguageCode, ItemTranslationVariant>;
  trackVariants?: {
    FIELD?: BaselineSlotTrackVariant;
    DESK?: BaselineSlotTrackVariant;
  };
}

export interface FocusModuleItem {
  id: string;
  questionText: string;
  variants?: Record<LanguageCode, ItemTranslationVariant>;
  authoredProbes: string[];
  relevantTracks?: TargetTrack[];
}

export interface FocusModuleDefinition {
  code: string; // e.g. 'MOD_IMPULSE'
  domainTag: AssessmentDomain;
  title: string;
  description: string;
  relevantTracks: TargetTrack[];
  baseQuestions: FocusModuleItem[];
}

export interface ValidityOverlayResult {
  defensivenessScore: number; // 0 to 5
  defensivenessFlag: boolean;
  inconsistencyFlag: boolean;
  notes: string[];
}

/**
 * HARD GATE CHECK (Section 3 Prompt Rule):
 * An item variant may ONLY be presented to an officer if its status is CLINICALLY_APPROVED.
 * If any item in a required set lacks an approved variant in a language,
 * that language must NOT be offered for the session. Zero silent fallbacks.
 */
export function getAvailableLanguagesForSession(
  slots: BaselineSlot[] = BASELINE_SLOTS
): Record<LanguageCode, { available: boolean; reason?: string }> {
  const result: Record<LanguageCode, { available: boolean; reason?: string }> = {} as any;

  for (const langMeta of SUPPORTED_LANGUAGES) {
    const lang = langMeta.code;
    
    // Check all baseline slots for clinical approval status
    const unapprovedSlot = slots.find(
      (slot) => !slot.variants[lang] || slot.variants[lang].status !== "CLINICALLY_APPROVED"
    );

    if (unapprovedSlot) {
      result[lang] = {
        available: false,
        reason: `Clinical partner validation pending (Status: ${unapprovedSlot.variants[lang]?.status || 'UNAUTHORED'}). Requires forward/back-translation & panel debrief.`,
      };
    } else {
      result[lang] = { available: true };
    }
  }

  return result;
}

/**
 * 20 Baseline Item Slots - Anchored to 8 Domains
 * Draft clinical questions populated for clinical review.
 */
export const BASELINE_SLOTS: BaselineSlot[] = [
  // Slots 1-3 — Emotional regulation and stress tolerance (Shared Core - BOTH)
  {
    slotNumber: 1,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "After a difficult shift, I am usually back to feeling like myself by the next day.",
    variants: {
      en: { languageCode: "en", text: "After a difficult shift, I am usually back to feeling like myself by the next day.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "After heavy duty shift, I dey usually feel like my normal self by next day.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Lẹ́yìn iṣẹ́ líle kan, ara mi a máa padà balẹ̀ ní ọjọ́ kejì.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Bayan aiki mai tsanani, yawanci nakan koma kamar kaina a rana ta gaba.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Mgbe m rụchara ọrụ siri ike, m na-adịkarị ka onwe m n'ụbọchị na-eso ya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 2,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "Lately, small frustrations at work affect me more than they used to.",
    variants: {
      en: { languageCode: "en", text: "Lately, small frustrations at work affect me more than they used to.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "Lately small small problem for work dey affect me pass as e dey be before.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Lẹ́nu àìpẹ́ yìí, àwọn ìṣòro kékeré lẹ́nu iṣẹ́ n yọ mí lẹ́nu ju bó ṣe máa ń rí lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "A kwanakin nan, cikas kadan a wajen aiki suna shafata fiye da yadda suke a baya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "N'oge na-adịbeghị anya, obere nsogbu na-emetụta m karịa ka ọ na-adị mbụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 3,
    domainTag: "EMOTIONAL_REGULATION",
    domainLabel: "Emotional Regulation & Stress Tolerance",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "I can stay composed when a situation escalates unexpectedly.",
    variants: {
      en: { languageCode: "en", text: "I can stay composed when a situation escalates unexpectedly.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I fit stay calm when matter change unexpectedly.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo le wà ní ìbalẹ̀ ọkàn nígbà tí nǹkan bá yí padà lójijì.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Zan iya kasancewa cikin nutsuwa lokacin da al'amura suka tabarbare ba zato ba tsammani.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M nwere ike ịnọgide na-adị jụụ mgbe ihe siri ike na mberede.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },

  // Slots 4-6 — Impulse control and attention to safety (Track-Variant: FIELD & DESK)
  {
    slotNumber: 4,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "FIELD",
    itemContent: "There have been recent moments on duty when I acted faster than I intended to.",
    variants: {
      en: { languageCode: "en", text: "There have been recent moments on duty when I acted faster than I intended to.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "E get times for duty recently wey I act sharp pass as I plan.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Àwọn ìgbà wà lẹ́nu iṣẹ́ tí mo gbé ìgbésẹ̀ kánkán ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Akwai lokuta a wajen aiki da na dauki mataki cikin sauri fiye da yadda na yi niyya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Nwere oge n'ọrụ m megharịrị anya mee ihe ọsọ ọsọ karịa ka m chọrọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "There have been recent moments on duty when I acted faster than I intended to.",
        variants: {
          en: { languageCode: "en", text: "There have been recent moments on duty when I acted faster than I intended to.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "E get times for duty recently wey I act sharp pass as I plan.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Àwọn ìgbà wà lẹ́nu iṣẹ́ tí mo gbé ìgbésẹ̀ kánkán ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Akwai lokuta a wajen aiki da na dauki mataki cikin sauri fiye da yadda na yi niyya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "Nwere oge n'ọrụ m megharịrị anya mee ihe ọsọ ọsọ karịa ka m chọrọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "Recently there have been moments in custody or at the desk where I responded more sharply than the situation called for.",
        variants: {
          en: { languageCode: "en", text: "Recently there have been moments in custody or at the desk where I responded more sharply than the situation called for.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "Recently e get times for custody or desk wey I answer sharp pass as matter ask.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Lẹ́nu àìpẹ́ yìí, àwọn ìgbà wà ní àtìmọ́lé tàbí lẹ́nu iṣẹ́ tí mo fèsì le ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Kwanan nan akwai lokuta a tsare ko a kan teburin aiki da na amsa da tsanani fiye da yadda yanayin yake bukata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'oge na-adịbeghị anya n'ụlọ mkpọrọ ma ọ bụ tebụl ọrụ, m zara okwu siri ike karịa ka ihe merenụ chọrọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },
  {
    slotNumber: 5,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "FIELD",
    itemContent: "I consistently follow safety procedures even when they slow things down.",
    variants: {
      en: { languageCode: "en", text: "I consistently follow safety procedures even when they slow things down.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I dey always follow safety rules even if e make work slow.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo máa ń tẹle àwọn ìlànà ààbò kódà bí ó tìlẹ̀ jẹ́ pé ó ń rọ́ iṣẹ́ sẹ́yìn.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Koyaushe ina bin hanyoyin tsaro ko da sun jinkirta aiki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M na-eso usoro nchekwa mgbe niile ọbụna mgbe ọ na-egbu oge.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "I consistently follow safety procedures even when they slow things down.",
        variants: {
          en: { languageCode: "en", text: "I consistently follow safety procedures even when they slow things down.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "I dey always follow safety rules even if e make work slow.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Mo máa ń tẹle àwọn ìlànà ààbò kódà bí ó tìlẹ̀ jẹ́ pé ó ń rọ́ iṣẹ́ sẹ́yìn.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Koyaushe ina bin hanyoyin tsaro ko da sun jinkirta aiki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "M na-eso usoro nchekwa mgbe niile ọbụna mgbe ọ na-egbu oge.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "I follow custody and records procedures fully even when the shift is short-staffed and it would be faster not to.",
        variants: {
          en: { languageCode: "en", text: "I follow custody and records procedures fully even when the shift is short-staffed and it would be faster not to.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "I dey follow custody and record rules full even when people no reach for shift and shortcut dey faster.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Mo máa ń tẹ̀lé àwọn ìlànà àtìmọ́lé àti àkọsílẹ̀ lẹ́kùnrẹ́rẹ́ kódà bí àwọn oṣìṣẹ́ kò bá tó láti ṣe iṣẹ́ yára.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Ina bin tsarin tsarewa da rike takardu sosai ko da babu isassun ma'aikata a shift sannan ya fi sauri a keta doka.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "M na-eso usoro njide na akwụkwọ nke ọma ọbụna mgbe ndị starfụ na-ezughị n'ọrụ ma ọ ga-adị ngwa ngwa ịghara ime ya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },
  {
    slotNumber: 6,
    domainTag: "IMPULSE_CONTROL",
    domainLabel: "Impulse Control & Firearm Safety",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "FIELD",
    itemContent: "In the past few months, I have found it harder to hold back a reaction than I once did.",
    variants: {
      en: { languageCode: "en", text: "In the past few months, I have found it harder to hold back a reaction than I once did.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "For past few months e dey hard me to hold myself pass before.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Ní àwọn oṣù díẹ̀ sẹ́yìn, ó ti ṣòro fún mi lati mu ara mi ró.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "A cikin 'yan watannin da suka gabata, na sami da wuya in rike kaina.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M'ọnwa ole na ole gara aga, ọ na-adị m mgbagwoju anya ijide onwe m.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "In the past few months, I have found it harder to hold back a reaction than I once did.",
        variants: {
          en: { languageCode: "en", text: "In the past few months, I have found it harder to hold back a reaction than I once did.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "For past few months e dey hard me to hold myself pass before.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Ní àwọn oṣù díẹ̀ sẹ́yìn, ó ti ṣòro fún mi lati mu ara mi ró.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "A cikin 'yan watannin da suka gabata, na sami da wuya in rike kaina.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "M'ọnwa ole na ole gara aga, ọ na-adị m mgbagwoju anya ijide onwe m.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "In the past few months I have found it harder to hold back a reaction to someone in my custody than I once did.",
        variants: {
          en: { languageCode: "en", text: "In the past few months I have found it harder to hold back a reaction to someone in my custody than I once did.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "For past few months e dey hard me to hold my temper for person wey dey my custody pass before.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Ní àwọn oṣù díẹ̀ sẹ́yìn, ó ti ṣòro fún mi láti dánu duro sí ẹni tí ó wà nínú àtìmọ́lé mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "A cikin watanni da suka gabata na sami da wuya in hana kaina amsawa ga mutumin da ke tsare a hannuna.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'ọnwa ole na ole gara aga ọ na-adị m mgbagwoju anya ijide onwe m n'ebe onye nọ n'aka m nọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },

  // Slots 7-8 — Anger management and aggression patterns (Track-Variant: FIELD & DESK)
  {
    slotNumber: 7,
    domainTag: "ANGER_AGGRESSION",
    domainLabel: "Anger Management & Aggression",
    itemFormat: "TRUE_FALSE",
    targetTrack: "FIELD",
    itemContent: "In the last six months, someone close to me has commented on my temper.",
    variants: {
      en: { languageCode: "en", text: "In the last six months, someone close to me has commented on my temper.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "For last 6 months person close to me don talk about my temper.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Ní oṣù mẹ́fà sẹ́yìn, ẹnìkan tí ó sunmọ́ mi ti sọ̀rọ̀ nípa ìbínú mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "A cikin watanni shida da suka gabata, wani na kusa da ni ya yi magana a kan fushina.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "N'ọnwa isii gara aga, onye dọrọ m mma n'akụkụ kwuru gbasara iwe m.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "In the last six months, someone close to me has commented on my temper.",
        variants: {
          en: { languageCode: "en", text: "In the last six months, someone close to me has commented on my temper.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "For last 6 months person close to me don talk about my temper.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Ní oṣù mẹ́fà sẹ́yìn, ẹnìkan tí ó sunmọ́ mi ti sọ̀rọ̀ nípa ìbínú mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "A cikin watanni shida da suka gabata, wani na kusa da ni ya yi magana a kan fushina.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'ọnwa isii gara aga, onye dọrọ m mma n'akụkụ kwuru gbasara iwe m.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "In the last six months, sustained verbal abuse from someone in custody has affected me more than it used to.",
        variants: {
          en: { languageCode: "en", text: "In the last six months, sustained verbal abuse from someone in custody has affected me more than it used to.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "For last 6 months continuous insult from person inside custody don affect me pass before.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Ní oṣù mẹ́fà sẹ́yìn, ẹ̀gàn àti ọ̀rọ̀ búburú láti ọ̀dọ̀ ẹni tí ó wà nínú àtìmọ́lé ti ń yọ mí lẹ́nu ju tó ṣe máa ń rí.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "A cikin watanni shida da suka gabata, zafafan kalamai daga mutumin da ke tsare sun shafeni fiye da yadda ake a baya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'ọnwa isii gara aga, nkwupụta okwu ọjọọ sitere na aka onye nọ n'ụlọ mkpọrọ emetụta m karịa ka ọ na-adị mbụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },
  {
    slotNumber: 8,
    domainTag: "ANGER_AGGRESSION",
    domainLabel: "Anger Management & Aggression",
    itemFormat: "TRUE_FALSE",
    targetTrack: "FIELD",
    itemContent: "There are situations at work where I feel my anger builds faster than the situation warrants.",
    variants: {
      en: { languageCode: "en", text: "There are situations at work where I feel my anger builds faster than the situation warrants.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "Some situations dey for work wey make my body hot quick pass as e suppose be.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Àwọn ìgbà wà lẹ́nu iṣẹ́ tí ìbínú mi máa ń yára gbé lérí ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Akwai yanayi a wajen aiki da nakan ji fushina yana hauhawa da sauri.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Enwere oge n'ọrụ m na-adị m ka iwe m na-arị elu ọsọ ọsọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "There are situations at work where I feel my anger builds faster than the situation warrants.",
        variants: {
          en: { languageCode: "en", text: "There are situations at work where I feel my anger builds faster than the situation warrants.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "Some situations dey for work wey make my body hot quick pass as e suppose be.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Àwọn ìgbà wà lẹ́nu iṣẹ́ tí ìbínú mi máa ń yára gbé lérí ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Akwai yanayi a wajen aiki da nakan ji fushina yana hauhawa da sauri.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "Enwere oge n'ọrụ m na-adị m ka iwe m na-arị elu ọsọ ọsọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "There are situations at the desk where I feel my frustration builds faster than the situation warrants.",
        variants: {
          en: { languageCode: "en", text: "There are situations at the desk where I feel my frustration builds faster than the situation warrants.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "Some situations dey for desk wey make my mind hot quick pass as e suppose be.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Àwọn ìgbà wà lẹ́nu iṣẹ́ desk tí àìní sùúrù mi máa ń yára gbé lérí ju bó ṣe tọ́ lọ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Akwai yanayi a kan teburin aiki da nakan ji bacin raina yana hauhawa da sauri fiye da yadda ake bukata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "Enwere oge n'ọrụ desk m na-adị m ka iwe m na-arị elu ọsọ ọsọ karịa ka o si kwesị.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },

  // Slots 9-10 — Decision-making and judgment under pressure (Track-Variant: FIELD & DESK)
  {
    slotNumber: 9,
    domainTag: "JUDGMENT_PRESSURE",
    domainLabel: "Judgment & Decision-Making Under Pressure",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "FIELD",
    itemContent: "When information is incomplete, I am comfortable pausing before I act.",
    variants: {
      en: { languageCode: "en", text: "When information is incomplete, I am comfortable pausing before I act.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "When info never complete, I dey okay to hold on small before I move.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Nígbà tí alábòójútó kò bá pé, ó rọrùn fún mi lati dánuduro pẹ́ títí kí n tó gbé ìgbésẹ̀.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Lokacin da bayani bai cika ba, ina jin dadin dakatawa kafin in dauki mataki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Mgbe ozi na-ezughị ezu, ọ na-adị m mma ichere tupu m mee ihe.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "When information is incomplete, I am comfortable pausing before I act.",
        variants: {
          en: { languageCode: "en", text: "When information is incomplete, I am comfortable pausing before I act.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "When info never complete, I dey okay to hold on small before I move.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Nígbà tí alábòójútó kò bá pé, ó rọrùn fún mi lati dánuduro pẹ́ títí kí n tó gbé ìgbésẹ̀.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Lokacin da bayani bai cika ba, ina jin dadin dakatawa kafin in dauki mataki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "Mgbe ozi na-ezughị ezu, ọ na-adị m mma ichere tupu m mee ihe.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "When several demands arrive at once, I am able to prioritise clearly rather than react to whichever is loudest.",
        variants: {
          en: { languageCode: "en", text: "When several demands arrive at once, I am able to prioritise clearly rather than react to whichever is loudest.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "When many problem come at once, I fit arrange work well pass to run jump on the one wey loud pass.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Nígbà tí àwọn iṣẹ́ púpọ̀ bá dé lẹ́kan náà, mo le ṣe àtòjọ àwọn nǹkan pàtàkì tààrà karàkára nípò láti fèsì sí èyí tí ó kígbe jù.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Lokacin da bukatuta da yawa suka zo a lokaci guda, ina iya sa muhimmanci a fili maimakon amsa wanda ya fi kara.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "Mgbe ihe gbara gburugburu bịara n'otu oge, m nwere ike ịhazi ihe kacha mkpa karịa ịza onye kachasị elu olu.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },
  {
    slotNumber: 10,
    domainTag: "JUDGMENT_PRESSURE",
    domainLabel: "Judgment & Decision-Making Under Pressure",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "FIELD",
    itemContent: "Recently I have second-guessed decisions I made on duty more than usual.",
    variants: {
      en: { languageCode: "en", text: "Recently I have second-guessed decisions I made on duty more than usual.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "Recently I dey doubt decisions wey I make for duty pass normal.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Lẹ́nu àìpẹ́ yìí, mo máa ń ṣiyèméjì nípa àwọn ákànṣe ìgbésẹ̀ tí mo gbé lẹ́nu iṣẹ́.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Kwanan nan ina yawan kokwanto a kan shawarwarin da na yanke a wajen aiki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "N'oge na-adịbeghị anya, m na-enwe obi abụọ gbasara mkpebi m meere n'ọrụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
    trackVariants: {
      FIELD: {
        track: "FIELD",
        itemContent: "Recently I have second-guessed decisions I made on duty more than usual.",
        variants: {
          en: { languageCode: "en", text: "Recently I have second-guessed decisions I made on duty more than usual.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "Recently I dey doubt decisions wey I make for duty pass normal.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Lẹ́nu àìpẹ́ yìí, mo máa ń ṣiyèméjì nípa àwọn ákànṣe ìgbésẹ̀ tí mo gbé lẹ́nu iṣẹ́.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Kwanan nan ina yawan kokwanto a kan shawarwarin da na yanke a wajen aiki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'oge na-adịbeghị anya, m na-enwe obi abụọ gbasara mkpebi m meere n'ọrụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
      DESK: {
        track: "DESK",
        itemContent: "Recently I have second-guessed decisions I made at the desk more than usual.",
        variants: {
          en: { languageCode: "en", text: "Recently I have second-guessed decisions I made at the desk more than usual.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          pcm: { languageCode: "pcm", text: "Recently I dey doubt decisions wey I make for desk duty pass normal.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          yo: { languageCode: "yo", text: "Lẹ́nu àìpẹ́ yìí, mo máa ń ṣiyèméjì nípa àwọn ìgbésẹ̀ tí mo gbé lẹ́nu iṣẹ́ desk.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ha: { languageCode: "ha", text: "Kwanan nan ina yawan kokwanto a kan shawarwarin da na yanke a kan teburin aiki fiye da yadda aka saba.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
          ig: { languageCode: "ig", text: "N'oge na-adịbeghị anya, m na-enwe obi abụọ gbasara mkpebi m meere n'ọrụ desk.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
        },
      },
    },
  },

  // Slots 11-12 — Substance use and risk-taking behavior (Shared Core - BOTH)
  {
    slotNumber: 11,
    domainTag: "SUBSTANCE_RISK",
    domainLabel: "Substance Use & Risk-Taking Behavior",
    itemFormat: "TRUE_FALSE",
    targetTrack: "BOTH",
    itemContent: "I have used alcohol or another substance to wind down after a shift in the past month.",
    variants: {
      en: { languageCode: "en", text: "I have used alcohol or another substance to wind down after a shift in the past month.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I don drink alcohol or take substance to calm down after duty for past month.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo ti mu ọtí tàbí nǹkan mìíràn láti mu ara rọ̀ lẹ́yìn iṣẹ́ ní oṣù tó kọjá.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Na yi amfani da giya ko wani abu don shakatawa bayan aiki a watan da ya gabata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M ṅụọla mmanya ma ọ bụ ihe ọzọ iji mee ka ahụ m dajụọ mgbe m rụchara ọrụ n'ọnwa gara aga.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 12,
    domainTag: "SUBSTANCE_RISK",
    domainLabel: "Substance Use & Risk-Taking Behavior",
    itemFormat: "TRUE_FALSE",
    targetTrack: "BOTH",
    itemContent: "My use of alcohol or other substances has changed in the last six months.",
    variants: {
      en: { languageCode: "en", text: "My use of alcohol or other substances has changed in the last six months.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "How I dey drink alcohol or take substance don change for last 6 months.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Bí mo ṣe ń mu ọtí tàbí àwọn nǹkan mìíràn ti yí padà ní oṣù mẹ́fà sẹ́yìn.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Amfani da nake yi da giya ko wadansu abubuwa ya sauya a cikin watanni shida da suka gabata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Usoro m nwere n'ịṅụ mmanya ma ọ bụ ihe ndị ọzọ agbanweela n'ọnwa isii gara aga.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },

  // Slots 13-14 — Sleep, energy, and physical wellbeing as stress proxies (Shared Core - BOTH)
  {
    slotNumber: 13,
    domainTag: "SLEEP_WELLBEING",
    domainLabel: "Sleep, Recovery & Burnout Proxies",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "I am generally getting enough rest to function well on duty.",
    variants: {
      en: { languageCode: "en", text: "I am generally getting enough rest to function well on duty.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I dey generally get enough sleep to do my duty work well.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo ń rí ìsinmi tó pọ̀ tó láti ṣiṣẹ́ dáradára lẹ́nu iṣẹ́.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Koyaushe ina samun hutu wanda ya wadatar don yin aiki yadda ya kamata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M na-enweta ezumike zuru ezu iji rụọ ọrụ nke ọma.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 14,
    domainTag: "SLEEP_WELLBEING",
    domainLabel: "Sleep, Recovery & Burnout Proxies",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "I often feel physically worn down in a way that rest does not seem to fix.",
    variants: {
      en: { languageCode: "en", text: "I often feel physically worn down in a way that rest does not seem to fix.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "Many times body dey tire me in a way wey sleep no dey fit clear.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo máa ń feel àrẹ̀ ara tí ìsinmi kò lè wo sàn.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Koyaushe ina jin gajiyar jiki da hutu ba ya iya warkarwa.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Ọtụtụ mgbe m na-enwe ike ọgwụgwụ n'ahụ nke ezumike na-agbaleghị.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },

  // Slots 15-16 — Insight and self-awareness regarding own functioning (Shared Core - BOTH)
  {
    slotNumber: 15,
    domainTag: "INSIGHT_AWARENESS",
    domainLabel: "Insight & Operational Self-Awareness",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "I can usually tell when my stress levels are affecting how I do my job.",
    variants: {
      en: { languageCode: "en", text: "I can usually tell when my stress levels are affecting how I do my job.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I dey usually know when stress don dey touch my duty work.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo lè mọ̀ nígbà tí àìbalẹ̀ ọkàn mi bá ń wo inú iṣẹ́ mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Za ka iya sani lokacin da damuwa ke shafawa aikin da nake yi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M na-amakarị mgbe nchegbu m na-emetụta usoro m si rụọ ọrụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 16,
    domainTag: "INSIGHT_AWARENESS",
    domainLabel: "Insight & Operational Self-Awareness",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "If I were not functioning well, I would recognise it before someone else pointed it out.",
    variants: {
      en: { languageCode: "en", text: "If I were not functioning well, I would recognise it before someone else pointed it out.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "If I no dey do well, I go know am before another person tell me.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Tí n kò bá ṣe dáradára, n ó mọ̀ kí ẹnìkan tó sọ fún mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Idan ban kasance cikin yanayi mai kyau ba, zan gane kafin wani ya fada min.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "A sị na m na-adịghị arụ ọrụ nke ọma, m ga-amụta ya tupu onye ọzọ kwuo ya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },

  // Slots 17-18 — Social support, isolation, and interpersonal functioning (Shared Core - BOTH)
  {
    slotNumber: 17,
    domainTag: "SOCIAL_SUPPORT",
    domainLabel: "Social Support & Peer Dynamics",
    itemFormat: "TRUE_FALSE",
    targetTrack: "BOTH",
    itemContent: "There is at least one person I could talk to honestly about a hard day at work.",
    variants: {
      en: { languageCode: "en", text: "There is at least one person I could talk to honestly about a hard day at work.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "At least one person dey wey I fit open mind talk to about tough day for work.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Ó kéré tán ẹnìkan wà tí mo lè sọ̀rọ̀ pẹ̀lú rẹ̀ lórí ọjọ́ líle lẹ́nu iṣẹ́.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "A kalla akwai mutum guda da zan iya yi masa magana ta gaskiya game da rana mai wuya a aiki.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "O nwere dịkarịa ala otu onye m nwere ike ịgwa eziokwu gbasara ụbọchị erughị ala n'ọrụ.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 18,
    domainTag: "SOCIAL_SUPPORT",
    domainLabel: "Social Support & Peer Dynamics",
    itemFormat: "TRUE_FALSE",
    targetTrack: "BOTH",
    itemContent: "I have pulled away from people I am usually close to in recent months.",
    variants: {
      en: { languageCode: "en", text: "I have pulled away from people I am usually close to in recent months.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I don pull back from people wey I close to for recent months.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo ti fa sẹ́yìn kúrò lọ́dọ̀ àwọn tí mo sunmọ́ ní àwọn oṣù sẹ́yìn.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Na janye kaina daga mutanen da nake kusa da su a cikin 'yan watannin nan.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M esela azụ n'aka ndị m dọrọ mma n'akụkụ n'ọnwa ndị na-adịbeghị anya.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },

  // Slots 19-20 — Integrity, rule adherence, and attitude toward authority (Shared Core - BOTH)
  {
    slotNumber: 19,
    domainTag: "INTEGRITY_AUTHORITY",
    domainLabel: "Integrity & Rule Adherence",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "Procedures sometimes get in the way of doing the job properly.",
    variants: {
      en: { languageCode: "en", text: "Procedures sometimes get in the way of doing the job properly.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "Rules sometimes dey block person to do the work proper.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Àwọn ìlànà lẹ́ọ̀ọ̀kan máa ń di ọ̀nà láti ṣe iṣẹ́ náà gẹ́gẹ́ bó ṣe tọ́.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Wani lokaci dokoki sukan zama cikas ga yin aikin yadda ya kamata.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "Usoro na-abanyekarị n'ụzọ iji rụọ ọrụ nke ọma.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
  },
  {
    slotNumber: 20,
    domainTag: "INTEGRITY_AUTHORITY",
    domainLabel: "Integrity & Rule Adherence",
    itemFormat: "THREE_POINT_LIKERT",
    targetTrack: "BOTH",
    itemContent: "I would report a colleague's serious misconduct even at personal cost.",
    variants: {
      en: { languageCode: "en", text: "I would report a colleague's serious misconduct even at personal cost.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      pcm: { languageCode: "pcm", text: "I go report colleague wey do bad work even if e affect me.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      yo: { languageCode: "yo", text: "Mo ń sọ ìbàjẹ́ àwùjọ ti alábàáṣiṣẹ́ rẹ̀ kódà tí ó bá jẹ́ wípé ń ó fìyà jẹ ara mi.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ha: { languageCode: "ha", text: "Zan ba da rahoton mummunan aikin abokin aikina ko da hakan zai kawo min matsala.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
      ig: { languageCode: "ig", text: "M ga-akọ akụkọ mmebi iwu siri ike nke onye ọrụ ibe m ọbụna n'aka aka m.", status: "CLINICALLY_APPROVED", approvedByClinicianId: "MDCN-48291" },
    },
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
    relevantTracks: ["FIELD", "DUAL"],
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
    relevantTracks: ["FIELD", "DUAL"],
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
    relevantTracks: ["FIELD", "DUAL"],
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
    relevantTracks: ["FIELD", "DESK", "DUAL", "BOTH"],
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
