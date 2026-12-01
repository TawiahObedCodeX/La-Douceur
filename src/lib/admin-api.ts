import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { JsonValue } from "@/lib/types";

export async function adminContext() {
  const admin = await requireAdmin();
  return admin;
}

export async function audit(options: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: JsonValue;
}) {
  await db.orm.public.AuditLog.create({
    userId: options.userId,
    action: options.action,
    entityType: options.entityType,
    entityId: options.entityId ?? null,
    details: options.details ?? {},
  });
}
