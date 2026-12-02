"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/client-api";
import { Badge, Card, DataTable } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";

type Phase = {
  id: string;
  phaseNumber: number;
  title: string;
  status: string;
  completionPercentage: number;
  notes: string | null;
};

export function PhasesManager({ initial }: { initial: Phase[] }) {
  const { notify } = useToast();
  const [phases, setPhases] = useState(initial);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  async function save(phase: Phase) {
    const status = draft[phase.phaseNumber] ?? phase.status;
    setSavingId(phase.id);
    try {
      const data = await apiRequest<{ phase: Phase }>("/api/admin/phases", {
        method: "PATCH",
        body: JSON.stringify({
          phaseNumber: phase.phaseNumber,
          status,
          completionPercentage: status === "COMPLETED" ? 100 : phase.completionPercentage,
        }),
      });
      setPhases((current) => current.map((item) => (item.id === phase.id ? data.phase : item)));
      notify("Phase updated.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update phase.", "error");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow">Delivery progress</p>
        <h1 className="mt-2 font-display text-3xl">Project phases</h1>
        <p className="mt-2 text-sm text-ash-500">This database view mirrors ROADMAP.md and IMPLEMENTATION_STATUS.md.</p>
      </div>
      <Card className="overflow-hidden">
        <DataTable headers={["#", "Phase", "Status", "Progress", ""]}>
          {phases.map((phase) => (
            <tr key={phase.id}>
              <td className="px-4 py-3 text-ash-400">{phase.phaseNumber}</td>
              <td className="px-4 py-3">
                <p className="font-medium">{phase.title}</p>
                {phase.notes && <p className="text-xs text-ash-400">{phase.notes}</p>}
              </td>
              <td className="px-4 py-3"><Badge tone={phase.status === "COMPLETED" ? "success" : phase.status === "BLOCKED" ? "danger" : "neutral"}>{phase.status.replaceAll("_", " ")}</Badge></td>
              <td className="px-4 py-3">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ash-100"><div className="h-full bg-ash-700" style={{ width: `${phase.completionPercentage}%` }} /></div>
                <span className="text-xs text-ash-400">{phase.completionPercentage}%</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Select value={draft[phase.phaseNumber] ?? phase.status} onChange={(e) => setDraft((current) => ({ ...current, [phase.phaseNumber]: e.target.value }))} className="w-40">
                    {["NOT_STARTED", "IN_PROGRESS", "BLOCKED", "COMPLETED"].map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                  </Select>
                  <Button size="sm" variant="outline" loading={savingId === phase.id} onClick={() => save(phase)}>Save</Button>
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      </Card>
    </div>
  );
}
