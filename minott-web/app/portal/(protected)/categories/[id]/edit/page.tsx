import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { updateCategory } from "@/lib/actions/admin-categories";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { getMainCategoryOptions } from "@/lib/category-options";
import { requireAdminSession } from "@/lib/portal";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const [category, mainCategories] = await Promise.all([
    db.category.findUnique({
      where: { id: Number(id) },
      include: { _count: { select: { children: true } } },
    }),
    getMainCategoryOptions(),
  ]);
  if (!category) notFound();

  return (
    <div>
      <h1 className="font-display-tight text-3xl">Edit Category</h1>
      <div className="mt-6">
        <CategoryForm
          action={updateCategory}
          category={category}
          parents={mainCategories.filter((c) => c.id !== category.id)}
          hasSubcategories={category._count.children > 0}
        />
      </div>
    </div>
  );
}
