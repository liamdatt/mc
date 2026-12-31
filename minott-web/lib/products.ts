import type { Prisma } from "@prisma/client";
import { cache } from "react";
import { CATEGORY_ALIASES } from "@/lib/category-aliases";
import { db } from "@/lib/db";
import { searchProducts } from "@/lib/product-search";

export type ListingSort = "az" | "za";

/** Only listings with something quotable: active, with ≥1 active variant. */
const LIVE_PRODUCT: Prisma.ProductWhereInput = {
  active: true,
  variants: { some: { active: true } },
};

const LISTING_INCLUDE = {
  category: { include: { parent: true } },
  variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

/** Products filed under a category or any of its subcategories. */
function inCategory(slug: string): Prisma.CategoryWhereInput {
  return { OR: [{ slug }, { parent: { slug } }] };
}

export type CategoryLeaf = { id: number; slug: string; name: string; count: number };
export type CategoryNode = CategoryLeaf & {
  description: string | null;
  imagePath: string | null;
  children: CategoryLeaf[];
};

/**
 * Main categories with their subcategories, each with the number of products a
 * customer would see there. A main category's count includes its
 * subcategories; empty subcategories are left out. cache(): the root layout,
 * the category bar and the page all read this in one request.
 */
export const getCategoryTree = cache(async function getCategoryTree(): Promise<CategoryNode[]> {
  const [cats, counts] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.product.groupBy({ by: ["categoryId"], where: LIVE_PRODUCT, _count: { _all: true } }),
  ]);
  const direct = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return cats
    .filter((c) => c.parentId === null)
    .map((c) => {
      const children = cats
        .filter((k) => k.parentId === c.id)
        .map((k) => ({ id: k.id, slug: k.slug, name: k.name, count: direct.get(k.id) ?? 0 }))
        .filter((k) => k.count > 0);
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        imagePath: c.imagePath,
        count: (direct.get(c.id) ?? 0) + children.reduce((sum, k) => sum + k.count, 0),
        children,
      };
    });
});

/** The live slug for a category link, following retired slugs; null if unknown. */
export async function resolveCategorySlug(slug: string): Promise<string | null> {
  const alias = CATEGORY_ALIASES[slug];
  const rows = await db.category.findMany({
    where: { slug: { in: alias ? [slug, alias] : [slug] } },
    select: { slug: true },
  });
  return rows.find((r) => r.slug === slug)?.slug ?? rows[0]?.slug ?? null;
}

/**
 * Product list for the catalog page. With a search term the best match comes
 * first unless a sort was picked; otherwise A–Z.
 */
export async function getProductsForListing(opts: {
  categorySlug?: string;
  q?: string;
  sort?: ListingSort;
}) {
  const products = await db.product.findMany({
    where: {
      ...LIVE_PRODUCT,
      ...(opts.categorySlug ? { category: inCategory(opts.categorySlug) } : {}),
    },
    include: LISTING_INCLUDE,
    orderBy: { name: opts.sort === "za" ? "desc" : "asc" },
  });
  const q = opts.q?.trim();
  if (!q) return { products, sizeRelaxed: false };
  const found = searchProducts(products, q);
  if (!opts.sort) return found;
  const hits = new Set(found.products.map((p) => p.id));
  return { ...found, products: products.filter((p) => hits.has(p.id)) };
}

export function getFeaturedProducts() {
  return db.product.findMany({
    where: { active: true, featured: true, variants: { some: { active: true } } },
    orderBy: { sortOrder: "asc" },
    include: {
      category: true,
      variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
    },
    take: 8,
  });
}

/**
 * A single live product by slug, or null. Product slugs are unique, so the
 * category in the URL is not needed to find it: the detail page redirects when
 * a product has since moved category. A listing whose variants were all removed
 * is an un-quotable dead end and counts as missing.
 */
export function getProductBySlug(slug: string) {
  return db.product.findFirst({ where: { slug, ...LIVE_PRODUCT }, include: LISTING_INCLUDE });
}

/** Main categories, each followed by its subcategories, for the public API. */
export async function getCategoriesForApi() {
  const [tree, descriptions] = await Promise.all([
    getCategoryTree(),
    db.category.findMany({ select: { id: true, description: true } }),
  ]);
  const descriptionOf = new Map(descriptions.map((d) => [d.id, d.description]));
  return tree.flatMap((c) =>
    [c, ...c.children].map((n) => ({
      slug: n.slug,
      name: n.name,
      description: descriptionOf.get(n.id) ?? null,
      parentSlug: n === c ? null : c.slug,
      parentName: n === c ? null : c.name,
      productCount: n.count,
    })),
  );
}

/** Filtered active-product list for the public API. */
export async function getProductsForApi(opts: {
  q?: string;
  categorySlug?: string;
  form?: string;
  isChemical?: boolean;
  sampleAvailable?: boolean;
  featured?: boolean;
  limit: number;
}) {
  const where: Prisma.ProductWhereInput = { active: true };
  if (opts.categorySlug) {
    where.category = inCategory((await resolveCategorySlug(opts.categorySlug)) ?? opts.categorySlug);
  }
  // Require ≥1 active variant (excludes emptied listings); fold the form filter
  // into the same `some` so we never clobber the active floor.
  const variantWhere: Prisma.ProductVariantWhereInput = { active: true };
  if (opts.form) {
    variantWhere.specLabel = "Form";
    variantWhere.specValue = opts.form;
  }
  where.variants = { some: variantWhere };
  if (opts.isChemical !== undefined) where.isChemical = opts.isChemical;
  if (opts.sampleAvailable !== undefined) where.sampleAvailable = opts.sampleAvailable;
  if (opts.featured !== undefined) where.featured = opts.featured;
  const q = opts.q?.trim();
  const products = await db.product.findMany({
    where,
    include: LISTING_INCLUDE,
    orderBy: { name: "asc" },
    // Search ranks in memory, so the limit can only be applied afterwards.
    take: q ? undefined : opts.limit,
  });
  return q ? searchProducts(products, q).products.slice(0, opts.limit) : products;
}
