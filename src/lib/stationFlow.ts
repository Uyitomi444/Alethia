export type OfficerStep = 1 | 2 | 3 | 4 | 5;

export interface StationProgress {
  photo: boolean;
  voice: boolean;
  consent: boolean;
  answers: Record<number, string>;
}

export interface SessionPayload {
  success?: boolean;
  registered?: boolean;
  hasSession?: boolean;
  status?: "unregistered" | "waiting" | "pending" | "expired" | "locked" | "token_missing" | "in_progress";
  sessionId?: string;
  workstation?: { label: string; centerName: string | null } | null;
  officer?: any;
  progress?: StationProgress;
  resumeStep?: 2 | 3 | 4;
  error?: string;
}

/**
 * Decide the station step after a session poll. Polling may only move the station
 * FORWARD out of step 1 (waiting/PIN); once the officer is in steps 2-5 the local
 * step wins and polling can only end the session (reset/expired by the proctor).
 */
export function reconcileStep(
  current: OfficerStep,
  data: SessionPayload
): { step: OfficerStep; ended: boolean } {
  if (current === 1) {
    if (data.status === "in_progress" && data.resumeStep) return { step: data.resumeStep, ended: false };
    return { step: 1, ended: false };
  }
  if (current === 5) return { step: 5, ended: false };
  // Steps 2-4: never move backward. Only a definitive "no longer in progress" ends the session.
  if (data.success && data.registered && data.status !== "in_progress") return { step: current, ended: true };
  return { step: current, ended: false };
}

