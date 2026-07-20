import { prisma } from '../lib/prisma';
import { DeterminationCategory } from '@prisma/client';

/**
 * Core Audit Logger Service for Alethia
 * Enforces strict tracking of all clinical data access and decision making.
 */

export const AuditLogger = {
  
  /**
   * Logs whenever a psychiatrist or clinical lead opens an officer's file.
   */
  async logCaseView(actorId: string, intakeSessionId: string, isConsultationOverride: boolean = false) {
    return prisma.auditLog.create({
      data: {
        actorId,
        action: 'CASE_VIEWED',
        targetTable: 'intake_sessions',
        targetRecordId: intakeSessionId,
        eventMetadata: {
          isConsultationOverride,
          warning: isConsultationOverride ? "CLINICAL LEAD OVERRIDE: Standing access used to view case." : null
        }
      }
    });
  },

  /**
   * Logs whenever a psychiatrist saves a draft or submits a final determination.
   * Explicitly captures the override reasoning if the AI's priority tier was overruled.
   */
  async logDetermination(
    actorId: string, 
    intakeSessionId: string, 
    isFinal: boolean, 
    determination: DeterminationCategory, 
    overrideReason?: string | null
  ) {
    return prisma.auditLog.create({
      data: {
        actorId,
        action: isFinal ? 'DETERMINATION_SUBMITTED' : 'DETERMINATION_DRAFTED',
        targetTable: 'intake_sessions',
        targetRecordId: intakeSessionId,
        justification: overrideReason || null,
        eventMetadata: {
          determination,
          isOverride: !!overrideReason
        }
      }
    });
  },

  /**
   * Logs whenever a case is reassigned (e.g., due to appeals or psychiatrist absence).
   */
  async logCaseReassignment(
    leadActorId: string, 
    intakeSessionId: string, 
    previousPsychiatristId: string | null, 
    newPsychiatristId: string | null, 
    reason: string
  ) {
    return prisma.auditLog.create({
      data: {
        actorId: leadActorId,
        action: 'CASE_REASSIGNED',
        targetTable: 'intake_sessions',
        targetRecordId: intakeSessionId,
        justification: reason,
        eventMetadata: {
          previousPsychiatristId,
          newPsychiatristId
        }
      }
    });
  },

  /**
   * Logs a consultation request between peers.
   */
  async logConsultationAccess(
    requestingPsychiatristId: string, 
    intakeSessionId: string, 
    consultedPsychiatristId: string | null
  ) {
    return prisma.auditLog.create({
      data: {
        actorId: requestingPsychiatristId,
        action: 'CONSULTATION_REQUESTED',
        targetTable: 'intake_sessions',
        targetRecordId: intakeSessionId,
        eventMetadata: {
          consultedPsychiatristId: consultedPsychiatristId || 'POOL'
        }
      }
    });
  }

};
