"use client";

export function SortSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <select
      id="sort"
      name="sort"
      defaultValue={defaultValue}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
      className="rounded-lg border border-ash-200 bg-white px-3 py-2 text-sm"
    >
      <option value="popular">Popularity</option>
      <option value="price-asc">Price: low to high</option>
      <option value="price-desc">Price: high to low</option>
      <option value="name">Name</option>
    </select>
  );
}
