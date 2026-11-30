"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { Badge, Card } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";

type AddOn = { id: string; name: string; additionalPrice: number; isAvailable: boolean };
type Group = { id: string; name: string; description: string | null; isAvailable: boolean; addOns: AddOn[] };

export function AddOnManager({ currency }: { currency: string }) {
  const { notify } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupName, setGroupName] = useState("");
  const [addOnNames, setAddOnNames] = useState<Record<string, string>>({});
  const [addOnPrices, setAddOnPrices] = useState<Record<string, string>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function load() {
    try {
      const data = await apiRequest<{ groups: Group[] }>("/api/admin/addon-groups");
      setGroups(data.groups);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load add-ons.", "error");
    }
  }
  useEffect(() => { void load(); }, []);

  async function createGroup(event: FormEvent) {
    event.preventDefault();
    try {
      await apiRequest("/api/admin/addon-groups", {
        method: "POST",
        body: JSON.stringify({ name: groupName, isAvailable: true }),
      });
      setGroupName("");
      notify("Add-on group created.");
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create group.", "error");
    }
  }

  async function addAddOn(groupId: string, event: FormEvent) {
    event.preventDefault();
    try {
      await apiRequest(`/api/admin/addon-groups/${groupId}/addons`, {
        method: "POST",
        body: JSON.stringify({
          name: addOnNames[groupId] ?? "",
          additionalPrice: Math.round(Number(addOnPrices[groupId] ?? 0) * 100),
          isAvailable: true,
        }),
      });
      setAddOnNames((current) => ({ ...current, [groupId]: "" }));
      setAddOnPrices((current) => ({ ...current, [groupId]: "" }));
      notify("Add-on created.");
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not create add-on.", "error");
    }
  }

  async function deleteAddOn(id: string) {
    try {
      await apiRequest(`/api/admin/addons/${id}`, { method: "DELETE" });
      setConfirmId(null);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete add-on.", "error");
    }
  }

  async function toggleGroup(group: Group) {
    try {
      await apiRequest(`/api/admin/addon-groups/${group.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable: !group.isAvailable }),
      });
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update group.", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Catalogue options</p>
        <h1 className="mt-2 font-display text-3xl">Add-on groups</h1>
        <p className="mt-2 text-sm text-ash-500">Reusable option groups can be attached to multiple products.</p>
      </div>

      <Card className="p-5">
        <form onSubmit={createGroup} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <Field label="New group name" htmlFor="group-name" required>
              <Input id="group-name" value={groupName} required onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. Smoothie Extras" />
            </Field>
          </div>
          <Button type="submit"><Plus className="h-4 w-4" /> Create group</Button>
        </form>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((group) => (
          <Card key={group.id} className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl">{group.name}</h2>
              <button type="button" onClick={() => toggleGroup(group)}>
                <Badge tone={group.isAvailable ? "success" : "neutral"}>{group.isAvailable ? "Active" : "Disabled"}</Badge>
              </button>
            </div>
            <ul className="mt-4 divide-y divide-ash-100">
              {group.addOns.map((addOn) => (
                <li key={addOn.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{addOn.name}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-ash-500">+{formatMoney(addOn.additionalPrice, currency)}</span>
                    <button type="button" onClick={() => setConfirmId(addOn.id)} className="text-red-500" aria-label={`Delete ${addOn.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                  </span>
                </li>
              ))}
            </ul>
            <form onSubmit={(event) => addAddOn(group.id, event)} className="mt-4 flex flex-wrap gap-2">
              <Input value={addOnNames[group.id] ?? ""} onChange={(e) => setAddOnNames((current) => ({ ...current, [group.id]: e.target.value }))} placeholder="Add-on name" required className="w-40 flex-1" />
              <Input type="number" min={0} step="0.01" value={addOnPrices[group.id] ?? ""} onChange={(e) => setAddOnPrices((current) => ({ ...current, [group.id]: e.target.value }))} placeholder={`Extra ${currency}`} className="w-32" />
              <Button type="submit" variant="outline" size="sm"><Plus className="h-3.5 w-3.5" /> Add</Button>
            </form>
          </Card>
        ))}
      </div>

      <Modal open={Boolean(confirmId)} onClose={() => setConfirmId(null)} title="Delete add-on">
        <p className="text-sm text-ash-600">This removes the option from the group. Existing orders keep their recorded snapshots.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmId(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => confirmId && void deleteAddOn(confirmId)}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
