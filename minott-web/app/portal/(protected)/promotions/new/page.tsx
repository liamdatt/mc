import { createPromotion } from "@/lib/actions/admin-promotions";
import { PromotionForm } from "@/components/admin/PromotionForm";
import { getCategoryOptions } from "@/lib/category-options";
import { requireAdminSession } from "@/lib/portal";

export default async function NewPromotionPage() {
  await requireAdminSession();
  const categories = await getCategoryOptions();

  return (
    <div>
      <h1 className="font-display-tight text-3xl">New Promotion</h1>
      <div className="mt-6">
        <PromotionForm action={createPromotion} categories={categories} />
      </div>
    </div>
  );
}
