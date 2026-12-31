"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/lib/products";

/**
 * Main-category strip directly under the site menu on every product page.
 * Scrolls sideways when the names don't fit. Lives in the products layout,
 * so the active category is read from the URL rather than passed down.
 */
export function CategoryBar({ categories }: { categories: CategoryNode[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // /products/all?category=… on the listing, /products/<category>/<slug> on a product.
  const slug =
    searchParams.get("category") ??
    (pathname.split("/").length === 4 ? pathname.split("/")[2] : null);
  const isActive = (c: CategoryNode) =>
    c.slug === slug || c.children.some((k) => k.slug === slug);

  return (
    <nav aria-label="Main product categories" className="bg-mec-ink pt-20 text-mec-pure">
      <ul className="mx-auto flex w-full max-w-[1280px] overflow-x-auto px-3 [scrollbar-width:none] md:px-7 xl:justify-between [&::-webkit-scrollbar]:hidden">
        {categories.map((c) => {
          const active = isActive(c);
          return (
            <li key={c.id} className="shrink-0">
              <Link
                href={`/products/all?category=${c.slug}`}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "block whitespace-nowrap border-b-2 px-3 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors hover:text-mec-pure",
                  active
                    ? "border-mec-red text-mec-pure"
                    : "border-transparent text-mec-pure/75 hover:border-mec-red/60",
                )}
              >
                {c.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
