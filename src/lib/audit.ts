import { createAdminClient } from "./supabase/admin";

export interface AuditLogParams {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  metadata?: Record<string, any>;
  ip?: string | null;
}

export async function logAuditEvent(params: AuditLogParams) {
  try {
    const supabase = createAdminClient();
    await supabase.from("audit_logs").insert({
      actor_id: params.actorId || null,
      action: params.action,
      entity: params.entity,
      entity_id: params.entityId,
      metadata: params.metadata || {},
      ip: params.ip || null,
    });
  } catch (err) {
    // Log failures should be recorded to server error logs without breaking core request
    console.error("Audit log error:", err);
  }
}
