import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCategoryTree,
  getProductsForListing,
  resolveCategorySlug,
  type ListingSort,
} from "@/lib/products";
import { Section } from "@/components/primitives/Section";
import { Container } from "@/components/primitives/Container";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { getLiveDealBadges, pickBadge, type DealBadge } from "@/lib/deals";
import { ProductCard, type ProductCardData } from "@/components/products/ProductCard";
import { ProductSubsection } from "@/components/products/ProductSubsection";
import { CategorySidebar } from "@/components/products/CategorySidebar";
import { ProductSort } from "@/components/products/ProductSort";
import { ProductSearchBar } from "@/components/products/ProductSearchBar";
import { ShowroomBanner } from "@/components/products/ShowroomBanner";
import { WhatsAppCta } from "@/components/products/WhatsAppCta";
import { CustomLogoBanner } from "@/components/products/CustomLogoBanner";
import { isLogoCategory } from "@/lib/quote-logos-shared";

export const metadata: Metadata = {
  title: "All Products — Chemicals, Janitorial, PPE & Paper | Minott Chemicals",
  description:
    "Browse Minott's full catalog: manufactured industrial & household chemicals, janitorial equipment, PPE, and paper products. Add items to your quote.",
};

type ProductWithCategory = Awaited<
  ReturnType<typeof getProductsForListing>
>["products"][number];

/** Map a Prisma product (with category) to the shape ProductCard expects. */
function toRow(p: ProductWithCategory, badges: DealBadge[]): ProductCardData {
  const variantCount = p.variants.length;
  const first = p.variants[0] ?? null;
  const onlyVariant =
    variantCount === 1 && first
      ? { id: first.id, sku: first.sku, label: first.label ?? "" }
      : null;

  // Listings no longer carry their own SKU / pack / spec — those live on the
  // variants. Surface the first variant's SKU + pack as a representative value,
  // and only show the spec pair when a single variant makes it unambiguous.
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    imagePath: p.imagePath,
    sku: first?.sku ?? null,
    packSize: variantCount === 1 ? first?.packSize ?? null : null,
    specLabel: variantCount === 1 ? first?.specLabel ?? null : null,
    specValue: variantCount === 1 ? first?.specValue ?? null : null,
    isChemical: p.isChemical,
    sampleAvailable: p.sampleAvailable,
    sdsUrl: p.sdsUrl,
    categorySlug: p.category.slug,
    categoryName: p.category.name,
    parentCategorySlug: p.category.parent?.slug ?? null,
    variantCount,
    onlyVariant,
    dealLabel: pickBadge(
      badges,
      p.id,
      p.variants.map((v) => v.id),
    ),
  };
}

export default async function AllProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
  }>;
}) {
  const sp = await searchParams;
  const sort: ListingSort | undefined =
    sp.sort === "za" || sp.sort === "az" ? sp.sort : undefined;
  const q = sp.q?.trim() || undefined;

  // Old links to retired categories go to whatever replaced them.
  if (sp.category) {
    const slug = await resolveCategorySlug(sp.category);
    if (slug !== sp.category) {
      redirect(slug ? `/products/all?category=${slug}` : "/products/all");
    }
  }

  const [categories, dealBadges, { products, sizeRelaxed }] = await Promise.all([
    getCategoryTree(),
    getLiveDealBadges(),
    getProductsForListing({ categorySlug: sp.category, q, sort }),
  ]);

  const parentCategory = categories.find(
    (c) => c.slug === sp.category || c.children.some((k) => k.slug === sp.category),
  );
  const activeCategory =
    parentCategory?.slug === sp.category
      ? parentCategory
      : parentCategory?.children.find((k) => k.slug === sp.category);
  const showLogoBanner =
    !!activeCategory && isLogoCategory(activeCategory.slug, parentCategory?.slug);
  const totalCount = products.length;
  // Subcategory and search views skip the intro so products sit higher up.
  const intro = activeCategory
    ? activeCategory === parentCategory && parentCategory.description
    : !q &&
      "Browse our complete range of high-quality chemicals, equipment, and supplies for every industry and business need.";

  // A main category lists its products under subcategory headings, with any
  // filed directly on it under "Other". Search results stay in ranked order.
  const groups =
    parentCategory && activeCategory === parentCategory && !q ? parentCategory.children : [];
  const groupSlugs = new Set(groups.map((g) => g.slug));
  const ungrouped = products.filter((p) => !groupSlugs.has(p.category.slug));

  return (
    <>
      <ShowroomBanner />
      <Section tone="light" className="pt-10">
      <Container>
        <nav className="text-sm text-mec-ink/60">
          <Link href="/" className="hover:text-mec-red">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/products" className="hover:text-mec-red">
            Products
          </Link>
          {parentCategory && activeCategory !== parentCategory && (
            <>
              {" "}
              /{" "}
              <Link
                href={`/products/all?category=${parentCategory.slug}`}
                className="hover:text-mec-red"
              >
                {parentCategory.name}
              </Link>
            </>
          )}
          {activeCategory && (
            <>
              {" "}
              / <span className="text-mec-ink">{activeCategory.name}</span>
            </>
          )}
        </nav>

        <div
          className={
            showLogoBanner
              ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center lg:gap-10"
              : undefined
          }
        >
          <div>
            <Eyebrow tone="red" className="mt-6">
              Catalog
            </Eyebrow>
            <h1 className="mt-4 font-display-tight text-h1 leading-[0.95]">
              {activeCategory ? (
                activeCategory.name
              ) : q ? (
                <>
                  Search <span className="text-mec-red">results</span>
                </>
              ) : (
                <>
                  All <span className="text-mec-red">Products</span>
                </>
              )}
            </h1>
            {intro && (
              <p className="mt-6 max-w-2xl text-lede text-mec-ink/80">{intro}</p>
            )}
          </div>
          {showLogoBanner && <CustomLogoBanner className="mt-8 lg:mt-6" />}
        </div>

        <div className="mt-8 max-w-xl">
          <ProductSearchBar />
        </div>
        <p className="mt-4 text-sm text-mec-ink/60">
          Add items to your quote as you browse, then submit it from the
          top-right — we respond within{" "}
          <span className="font-semibold text-mec-ink/80">48 hours</span>.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
          <CategorySidebar
            key={activeCategory?.slug ?? "all"}
            categories={categories}
            activeSlug={activeCategory?.slug}
            className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto"
          />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
              <p className="text-sm text-mec-ink/70">
                Showing{" "}
                <span className="font-semibold text-mec-ink">{totalCount}</span>{" "}
                {totalCount === 1 ? "product" : "products"}
                {q && (
                  <>
                    {" "}
                    for{" "}
                    <span className="font-semibold text-mec-ink">
                      &ldquo;{q}&rdquo;
                    </span>
                    {sizeRelaxed && " — we don't list that exact size, so here are the sizes we have"}
                  </>
                )}
              </p>
              <ProductSort searching={!!q} />
            </div>

            {totalCount === 0 ? (
              <p className="py-16 text-center text-mec-ink/60">
                No products match your search.
              </p>
            ) : groups.length > 0 ? (
              <div className="mt-6">
                {groups.map((g) => (
                  <ProductSubsection
                    key={g.slug}
                    title={g.name}
                    products={products
                      .filter((p) => p.category.slug === g.slug)
                      .map((p) => toRow(p, dealBadges))}
                  />
                ))}
                <ProductSubsection
                  title="Other"
                  products={ungrouped.map((p) => toRow(p, dealBadges))}
                />
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={toRow(p, dealBadges)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </Container>
    </Section>

      {/* Can't find what you need — WhatsApp CTA */}
      <div className="border-t border-black/10 bg-mec-mist/60 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="font-display-tight text-xl text-mec-ink">
              Can&apos;t find what you need?
            </p>
            <p className="mt-1 text-sm text-mec-ink/70">
              Our sales team is happy to help you find the right product.
            </p>
          </div>
          <WhatsAppCta />
        </div>
      </div>
    </>
  );
}
