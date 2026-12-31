import { CategoryBar } from "@/components/products/CategoryBar";
import { getCategoryTree } from "@/lib/products";

/** Every product page carries the main-category bar under the site menu. */
export default async function ProductsLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategoryTree();
  return (
    <>
      <CategoryBar categories={categories} />
      {children}
    </>
  );
}
