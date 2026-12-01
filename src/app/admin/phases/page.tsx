import { PhasesManager } from "@/components/admin/phases-manager";
import { db } from "@/lib/db";

export const metadata = { title: "Project Phases" };

export const dynamic = "force-dynamic";

export default async function AdminPhasesPage() {
  const phases = await db.orm.public.ProjectPhase.orderBy((phase) => phase.phaseNumber.asc()).all();
  return <PhasesManager initial={phases} />;
}
