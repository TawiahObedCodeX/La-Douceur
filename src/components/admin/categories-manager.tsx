"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { Badge, DataTable, EmptyState } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { slugify } from "@/lib/utils";
import { LoadingRegion } from "@/components/loading/primitives";
import { TableSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  sortOrder: number;
  _count: { products: number };
};

const empty = { name: "", slug: "", description: "", image: "", isActive: true, sortOrder: 0 };

export function CategoriesManager() {
  const { notify } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ ...empty });
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ categories: Category[] }>("/api/admin/categories");
      setCategories(data.categories);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function openForm(category?: Category) {
    setEditing(category ?? null);
    setForm(
      category
        ? { name: category.name, slug: category.slug, description: category.description ?? "", image: category.image ?? "", isActive: category.isActive, sortOrder: category.sortOrder }
        : { ...empty },
    );
    setFormOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder) };
      if (editing) {
        await apiRequest(`/api/admin/categories/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        notify("Category updated.");
      } else {
        await apiRequest("/api/admin/categories", { method: "POST", body: JSON.stringify(payload) });
        notify("Category created.");
      }
      setFormOpen(false);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save category.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: "DELETE" });
      notify("Category deleted.");
      setConfirmId(null);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete category.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="mt-2 font-display text-3xl">Categories</h1>
        </div>
        <Button onClick={() => openForm()}>New category</Button>
      </div>

      {loading ? (
        <LoadingRegion label="Loading categories">
          <TableSkeleton rows={8} columns={5} />
        </LoadingRegion>
      ) : error ? (
        <LoadError message={error} onRetry={() => void load()} />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories" description="Create your first category." />
      ) : (
        <div className="card-surface overflow-hidden">
          <DataTable headers={["Name", "Slug", "Products", "Status", "Actions"]}>
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="px-4 py-3 font-medium">{category.name}</td>
                <td className="px-4 py-3 text-xs text-ash-500">/{category.slug}</td>
                <td className="px-4 py-3">{category._count.products}</td>
                <td className="px-4 py-3"><Badge tone={category.isActive ? "success" : "neutral"}>{category.isActive ? "Active" : "Archived"}</Badge></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openForm(category)} className="rounded-lg p-2 text-ash-500 hover:bg-ash-100" aria-label={`Edit ${category.name}`}><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setConfirmId(category.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label={`Delete ${category.name}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit category" : "New category"}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Name" htmlFor="cat-name" required>
            <Input id="cat-name" value={form.name} required onChange={(e) => { const name = e.target.value; setForm((f) => ({ ...f, name, slug: editing ? f.slug : slugify(name) })); }} />
          </Field>
          <Field label="Slug" htmlFor="cat-slug" required>
            <Input id="cat-slug" value={form.slug} required onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
          </Field>
          <Field label="Description" htmlFor="cat-description">
            <Textarea id="cat-description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </Field>
          <Field label="Image path" htmlFor="cat-image" hint="Path under /public/images">
            <Input id="cat-image" value={form.image} placeholder="/images/category-smoothies.jpg" onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Sort order" htmlFor="cat-order">
              <Input id="cat-order" type="number" min={0} value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))} />
            </Field>
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-ash-800" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? "Save changes" : "Create category"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(confirmId)} onClose={() => setConfirmId(null)} title="Delete category">
        <p className="text-sm text-ash-600">This action cannot be undone. Categories containing products cannot be deleted.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmId(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => confirmId && remove(confirmId)}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
