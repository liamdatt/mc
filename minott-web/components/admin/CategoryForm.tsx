"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { CategoryFormState } from "@/lib/actions/admin-categories";

type CategoryValues = {
  id?: number;
  name?: string;
  slug?: string;
  description?: string | null;
  imagePath?: string | null;
  sortOrder?: number;
  parentId?: number | null;
};

export type ParentOption = { id: number; name: string };

const field =
  "mt-1 w-full rounded-sm border border-black/15 bg-mec-pure px-3 py-2 text-mec-ink outline-none focus:border-mec-red";
const label = "block text-xs font-semibold uppercase tracking-[0.1em] text-mec-ink/70";

export function CategoryForm({
  action,
  category,
  parents,
  hasSubcategories = false,
}: {
  action: (
    prevState: CategoryFormState,
    formData: FormData,
  ) => Promise<CategoryFormState>;
  category?: CategoryValues;
  /** Main categories this one can be filed under. */
  parents: ParentOption[];
  /** A category with subcategories has to stay a main category. */
  hasSubcategories?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const c = category ?? {};
  return (
    <form action={formAction} className="max-w-xl space-y-5">
      {c.id != null && <input type="hidden" name="id" value={c.id} />}
      <label className={label}>
        Name
        <input name="name" defaultValue={c.name ?? ""} required className={field} />
      </label>
      {hasSubcategories ? (
        <p className="text-sm text-mec-ink/70">
          This is a main category. It has subcategories, so it can&apos;t be
          moved under another one.
        </p>
      ) : (
        <label className={label}>
          Main category
          <select name="parentId" defaultValue={c.parentId ?? ""} className={field}>
            <option value="">None — this is a main category</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={label}>
        Slug (leave blank to auto-generate)
        <input name="slug" defaultValue={c.slug ?? ""} className={field} />
      </label>
      <label className={label}>
        Description
        <textarea
          name="description"
          defaultValue={c.description ?? ""}
          rows={3}
          className={`${field} resize-none`}
        />
      </label>
      <label className={label}>
        Image path
        <input name="imagePath" defaultValue={c.imagePath ?? ""} className={field} />
      </label>
      <label className={label}>
        Sort order
        <input
          name="sortOrder"
          type="number"
          defaultValue={c.sortOrder ?? 0}
          className={field}
        />
      </label>
      {state.error && <p className="text-sm text-mec-red">{state.error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-mec-red px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-mec-pure hover:bg-mec-red-hover disabled:opacity-50"
        >
          Save Category
        </button>
        <Link
          href="/portal/categories"
          className="px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-mec-ink/70 hover:text-mec-red"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
