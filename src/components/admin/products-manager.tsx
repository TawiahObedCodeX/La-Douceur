"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { Badge, EmptyState } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatMoney, slugify } from "@/lib/utils";
import { safeImageSrc } from "@/lib/images";
import { LoadingRegion } from "@/components/loading/primitives";
import { ProductGridSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";

type Variant = { id: string; name: string; additionalPrice: number; isAvailable: boolean };
type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  salePrice: number | null;
  image: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  ingredients: string | null;
  allergenInformation: string | null;
  dietaryInformation: string | null;
  preparationTime: number | null;
  preparationInfo: string | null;
  category: { name: string };
  variants: Variant[];
  addOnGroups: Array<{ groupId: string; group: { name: string } }>;
};
type Category = { id: string; name: string };
type Group = { id: string; name: string };

const blank = {
  categoryId: "",
  name: "",
  slug: "",
  description: "",
  basePrice: "",
  salePrice: "",
  image: "",
  isFeatured: false,
  isAvailable: true,
  ingredients: "",
  allergenInformation: "",
  dietaryInformation: "",
  preparationTime: "",
  preparationInfo: "",
  addOnGroupIds: [] as string[],
};

export function ProductsManager({ currency }: { currency: string }) {
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingVariant, setRemovingVariant] = useState(false);
  const [addingVariant, setAddingVariant] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ ...blank });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmVariantId, setConfirmVariantId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [productData, categoryData, groupData] = await Promise.all([
        apiRequest<{ products: Product[] }>(`/api/admin/products?search=${encodeURIComponent(search)}&pageSize=100`),
        apiRequest<{ categories: Category[] }>("/api/admin/categories"),
        apiRequest<{ groups: Group[] }>("/api/admin/addon-groups"),
      ]);
      setProducts(productData.products);
      setCategories(categoryData.categories);
      setGroups(groupData.groups);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [search]);

  function openForm(product?: Product) {
    setEditing(product ?? null);
    setForm(
      product
        ? {
            categoryId: products.find((p) => p.id === product.id)?.category?.name ? categories.find((c) => c.name === product.category.name)?.id ?? "" : "",
            name: product.name,
            slug: product.slug,
            description: product.description,
            basePrice: (product.basePrice / 100).toFixed(2),
            salePrice: product.salePrice != null ? (product.salePrice / 100).toFixed(2) : "",
            image: product.image ?? "",
            isFeatured: product.isFeatured,
            isAvailable: product.isAvailable,
            ingredients: product.ingredients ?? "",
            allergenInformation: product.allergenInformation ?? "",
            dietaryInformation: product.dietaryInformation ?? "",
            preparationTime: product.preparationTime != null ? String(product.preparationTime) : "",
            preparationInfo: product.preparationInfo ?? "",
            addOnGroupIds: product.addOnGroups.map((link) => link.groupId),
          }
        : { ...blank, categoryId: categories[0]?.id ?? "" },
    );
    setFormOpen(true);
  }

  async function uploadImage(file: File) {
    setUploadingImage(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await apiRequest<{ path: string }>("/api/admin/uploads", { method: "POST", body });
      setForm((current) => ({ ...current, image: data.path }));
      notify("Image uploaded.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not upload image.", "error");
    } finally {
      setUploadingImage(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      categoryId: form.categoryId,
      name: form.name,
      slug: form.slug,
      description: form.description,
      basePrice: Math.round(Number(form.basePrice) * 100),
      salePrice: form.salePrice ? Math.round(Number(form.salePrice) * 100) : null,
      image: form.image,
      isFeatured: form.isFeatured,
      isAvailable: form.isAvailable,
      ingredients: form.ingredients,
      allergenInformation: form.allergenInformation,
      dietaryInformation: form.dietaryInformation,
      preparationTime: form.preparationTime ? Number(form.preparationTime) : null,
      preparationInfo: form.preparationInfo,
      addOnGroupIds: form.addOnGroupIds,
    };
    try {
      if (editing) {
        await apiRequest(`/api/admin/products/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        notify("Product updated.");
      } else {
        await apiRequest("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
        notify("Product created. You can add options next.");
      }
      setFormOpen(false);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save product.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function addVariant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    setAddingVariant(true);
    try {
      await apiRequest(`/api/admin/products/${editing.id}/variants`, {
        method: "POST",
        body: JSON.stringify({
          name: data.get("name"),
          additionalPrice: Math.round(Number(data.get("price") ?? 0) * 100),
          isAvailable: true,
          sortOrder: editing.variants.length,
        }),
      });
      notify("Option added.");
      formElement.reset();
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add option.", "error");
    } finally {
      setAddingVariant(false);
    }
  }

  async function removeVariant(id: string) {
    setRemovingVariant(true);
    try {
      await apiRequest(`/api/admin/variants/${id}`, { method: "DELETE" });
      setConfirmVariantId(null);
      notify("Option removed.");
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not remove option.", "error");
    } finally {
      setRemovingVariant(false);
    }
  }

  async function archive(id: string) {
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: "DELETE" });
      notify("Product deleted.");
      setConfirmId(null);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not archive product.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const imageSrc = safeImageSrc(form.image);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="mt-2 font-display text-3xl">Products</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} className="w-56" />
          <Button onClick={() => openForm()}><Plus className="h-4 w-4" /> New product</Button>
        </div>
      </div>

      {loading ? (
        <LoadingRegion label="Loading products">
          <ProductGridSkeleton count={8} layout="admin" />
        </LoadingRegion>
      ) : error ? (
        <LoadError message={error} onRetry={() => void load()} />
      ) : products.length === 0 ? (
        <EmptyState title="No products" description="Create a product to start building your menu." />
      ) : (
        <>
          <p className="mb-5 text-xs text-ash-400">
            {products.length} product{products.length === 1 ? "" : "s"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {products.map((product) => {
              const imageSrc = safeImageSrc(product.image);
              return (
                <article key={product.id} className="card-surface group flex h-full flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden bg-ash-100">
                    {imageSrc ? (
                      <img
                        src={imageSrc}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-sm text-ash-400">No image</span>
                    )}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                      <Badge tone={product.isAvailable ? "success" : "danger"}>
                        {product.isAvailable ? "Available" : "Unavailable"}
                      </Badge>
                      {product.isFeatured && <Badge tone="citrus">Featured</Badge>}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="eyebrow mb-2">{product.category?.name}</p>
                    <h3 className="font-display text-xl leading-tight text-ash-800">{product.name}</h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-ash-500">
                      {product.description || "No description yet."}
                    </p>

                    <div className="mt-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-ash-800">
                          {formatMoney(product.salePrice ?? product.basePrice, currency)}
                        </p>
                        {product.salePrice != null && (
                          <p className="text-xs text-ash-400 line-through">
                            {formatMoney(product.basePrice, currency)}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-ash-400">
                        {product.variants.length} option{product.variants.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ash-100 pt-4">
                      <Button type="button" variant="outline" size="sm" onClick={() => openForm(product)} aria-label={`Edit ${product.name}`}>
                        <Pencil className="h-4 w-4" /> Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmId(product.id)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Delete ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.name}` : "New product"}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="p-name" required>
              <Input id="p-name" value={form.name} required onChange={(e) => { const name = e.target.value; setForm((f) => ({ ...f, name, slug: editing ? f.slug : slugify(name) })); }} />
            </Field>
            <Field label="Slug" htmlFor="p-slug" required>
              <Input id="p-slug" value={form.slug} required onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
            </Field>
          </div>
          <Field label="Category" htmlFor="p-category" required>
            <select id="p-category" className="input-base" value={form.categoryId} required onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
              <option value="">Select a category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </Field>
          <Field label="Description" htmlFor="p-description" required>
            <Textarea id="p-description" value={form.description} required onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={`Base price (${currency})`} htmlFor="p-price" required>
              <Input id="p-price" type="number" min={0} step="0.01" value={form.basePrice} required onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))} />
            </Field>
            <Field label={`Sale price (${currency})`} htmlFor="p-sale">
              <Input id="p-sale" type="number" min={0} step="0.01" value={form.salePrice} onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))} />
            </Field>
            <Field label="Prep time (minutes)" htmlFor="p-prep">
              <Input id="p-prep" type="number" min={0} value={form.preparationTime} onChange={(e) => setForm((f) => ({ ...f, preparationTime: e.target.value }))} />
            </Field>
          </div>
          <Field label="Product image" htmlFor="p-image-file" hint="Upload JPG, PNG, WebP or GIF up to 5 MB.">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-ash-200 bg-ash-50 p-3">
              {imageSrc ? (
                <img src={imageSrc} alt="Selected product" className="h-16 w-16 rounded-lg border border-ash-100 object-cover" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-ash-200 bg-white text-[11px] text-ash-400">No image</span>
              )}
              <div className="min-w-48 flex-1">
                <input
                  id="p-image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadImage(file);
                    event.target.value = "";
                  }}
                  className="block w-full text-xs text-ash-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ash-800 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-ash-700"
                />
                <p className="mt-1 text-[11px] text-ash-400">
                  {uploadingImage ? "Uploading…" : "The uploaded image is saved with the product."}
                </p>
              </div>
              {form.image && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, image: "" }))}>
                  Remove
                </Button>
              )}
            </div>
          </Field>
          <Field label="Or use an existing image path" htmlFor="p-image" hint="Local path starting with / or an http(s) URL.">
            <Input id="p-image" value={form.image} onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))} />
          </Field>
          <Field label="Ingredients" htmlFor="p-ingredients"><Textarea id="p-ingredients" value={form.ingredients} onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Allergen information" htmlFor="p-allergens"><Textarea id="p-allergens" value={form.allergenInformation} onChange={(e) => setForm((f) => ({ ...f, allergenInformation: e.target.value }))} /></Field>
            <Field label="Dietary information" htmlFor="p-dietary"><Textarea id="p-dietary" value={form.dietaryInformation} onChange={(e) => setForm((f) => ({ ...f, dietaryInformation: e.target.value }))} /></Field>
          </div>
          <Field label="Preparation information" htmlFor="p-prep-info"><Input id="p-prep-info" value={form.preparationInfo} onChange={(e) => setForm((f) => ({ ...f, preparationInfo: e.target.value }))} /></Field>
          <fieldset>
            <legend className="label-base">Available add-on groups</legend>
            <div className="flex flex-wrap gap-3">
              {groups.map((group) => (
                <label key={group.id} className="flex items-center gap-2 text-sm text-ash-600">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-ash-800"
                    checked={form.addOnGroupIds.includes(group.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        addOnGroupIds: e.target.checked ? [...f.addOnGroupIds, group.id] : f.addOnGroupIds.filter((id) => id !== group.id),
                      }))
                    }
                  />
                  {group.name}
                </label>
              ))}
              {groups.length === 0 && <p className="text-xs text-ash-400">No add-on groups configured yet.</p>}
            </div>
          </fieldset>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ash-800" checked={form.isAvailable} onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))} /> Available</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ash-800" checked={form.isFeatured} onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))} /> Featured</label>
          </div>
          <div className="flex justify-end gap-2 border-t border-ash-100 pt-4">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={uploadingImage}>{editing ? "Save changes" : "Create product"}</Button>
          </div>
        </form>

        {editing && (
          <div className="mt-8 border-t border-ash-100 pt-6">
            <h3 className="font-display text-lg">Product options</h3>
            <ul className="mt-4 space-y-2">
              {editing.variants.map((variant) => (
                <li key={variant.id} className="flex items-center justify-between rounded-xl bg-ash-50 px-4 py-2 text-sm">
                  <span>{variant.name} · +{formatMoney(variant.additionalPrice, currency)} {!variant.isAvailable && <span className="text-xs text-red-600">(unavailable)</span>}</span>
                  <button type="button" onClick={() => setConfirmVariantId(variant.id)} className="p-1 text-red-500" aria-label={`Remove ${variant.name}`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
            <form onSubmit={addVariant} className="mt-4 flex flex-wrap gap-2">
              <Input name="name" placeholder="Option name (e.g. Large)" required className="w-56" />
              <Input name="price" type="number" min={0} step="0.01" placeholder={`Extra ${currency}`} className="w-36" />
              <Button type="submit" variant="outline" size="sm" loading={addingVariant}><Plus className="h-4 w-4" /> Add option</Button>
            </form>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(confirmVariantId)} onClose={() => setConfirmVariantId(null)} title="Remove option">
        <p className="text-sm text-ash-600">Removing an option makes it unavailable for future orders. Historical order records are unchanged.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmVariantId(null)} disabled={removingVariant}>Cancel</Button>
          <Button variant="danger" loading={removingVariant} onClick={() => confirmVariantId && void removeVariant(confirmVariantId)}>Remove</Button>
        </div>
      </Modal>

      <Modal open={Boolean(confirmId)} onClose={() => setConfirmId(null)} title="Delete product">
        <p className="text-sm text-ash-600">Deleting hides the product from the storefront and menu while preserving historical order records.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmId(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => confirmId && archive(confirmId)}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
