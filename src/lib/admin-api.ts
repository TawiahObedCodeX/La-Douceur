import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function adminContext() {
  const admin = await requireAdmin();
  return admin;
}

export async function audit(options: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  await db.auditLog.create({
    data: {
      userId: options.userId,
      action: options.action,
      entityType: options.entityType,
      entityId: options.entityId ?? null,
      details: (options.details ?? {}) as Prisma.InputJsonValue,
    },
  });
}
