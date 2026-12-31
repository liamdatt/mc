import { db } from "@/lib/db";

/** All categories for the portal pickers; subcategories read "Parent › Child". */
export async function getCategoryOptions(): Promise<
  { id: number; name: string }[]
> {
  const cats = await db.category.findMany({
    select: { id: true, name: true, parent: { select: { name: true } } },
  });
  return cats
    .map((c) => ({
      id: c.id,
      name: c.parent ? `${c.parent.name} › ${c.name}` : c.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Main categories only, for choosing where a subcategory belongs. */
export function getMainCategoryOptions(): Promise<{ id: number; name: string }[]> {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });
}
