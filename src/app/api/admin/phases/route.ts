import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { z } from "zod";

export async function GET() {
  try {
    await adminContext();
    const phases = await db.orm.public.ProjectPhase.orderBy((phase) => phase.phaseNumber.asc()).all();
    return ok({ phases });
  } catch (error) {
    return fail(error);
  }
}

const patchSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "BLOCKED", "COMPLETED"]),
  completionPercentage: z.number().int().min(0).max(100),
  notes: z.string().max(4000).optional(),
});

export async function PATCH(request: Request) {
  try {
    const admin = await adminContext();
    const body = await parseJson(request);
    const { phaseNumber, ...input } = z
      .object({ phaseNumber: z.number().int().min(0).max(10) })
      .merge(patchSchema)
      .parse(body);
    const existing = await db.orm.public.ProjectPhase.where({ phaseNumber }).first();
    if (!existing) throw new NotFoundError("Project phase not found.");
    const phase = await db.orm.public.ProjectPhase.where({ id: existing.id }).update({
      ...input,
      ...(input.status === "COMPLETED" ? { completedAt: new Date() } : {}),
    });
    if (!phase) throw new NotFoundError("Project phase not found.");
    await audit({ userId: admin.id, action: "PHASE_UPDATED", entityType: "ProjectPhase", entityId: phase.id });
    return ok({ phase });
  } catch (error) {
    return fail(error);
  }
}
