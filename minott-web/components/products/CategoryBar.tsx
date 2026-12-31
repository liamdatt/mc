"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/lib/products";

const href = (slug: string) => `/products/all?category=${encodeURIComponent(slug)}`;

/**
 * Main-category strip directly under the site menu on every product page.
 * From `lg` up each category drops down its subcategories, on hover or with
 * its arrow button. Below that the strip scrolls sideways (which would clip a
 * dropdown) and subcategories are in the page's "Browse categories" list.
 * Lives in the products layout, so the active category comes from the URL.
 */
export function CategoryBar({ categories }: { categories: CategoryNode[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [openId, setOpenId] = useState<number | null>(null);
  // /products/all?category=… on the listing, /products/<category>/<slug> on a product.
  const slug =
    searchParams.get("category") ??
    (pathname.split("/").length === 4 ? pathname.split("/")[2] : null);
  const close = () => setOpenId(null);

  return (
    <nav
      aria-label="Main product categories"
      className="relative z-[60] bg-mec-ink pt-20 text-mec-pure"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <ul className="mx-auto flex w-full max-w-[1280px] overflow-x-auto px-3 [scrollbar-width:none] md:px-7 lg:justify-between lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {categories.map((c, i) => {
          const active = c.slug === slug || c.children.some((k) => k.slug === slug);
          const open = openId === c.id;
          const panelId = `category-menu-${c.id}`;
          return (
            <li
              key={c.id}
              className="relative shrink-0"
              // Mouse only: a tap also fires "enter", which would undo the arrow's toggle.
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpenId(c.id)}
              onPointerLeave={(e) => e.pointerType === "mouse" && close()}
            >
              <div
                className={cn(
                  "flex items-center border-b-2 transition-colors",
                  active ? "border-mec-red" : "border-transparent hover:border-mec-red/60",
                )}
              >
                <Link
                  href={href(c.slug)}
                  onClick={close}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "block whitespace-nowrap px-3 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors hover:text-mec-pure lg:pr-1 lg:text-[11px] lg:tracking-[0.04em] xl:text-[12px] xl:tracking-[0.08em]",
                    active || open ? "text-mec-pure" : "text-mec-pure/75",
                  )}
                >
                  {c.name}
                </Link>
                {c.children.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : c.id)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={`${c.name} subcategories`}
                    className="hidden h-8 w-6 place-items-center text-mec-pure/70 transition-colors hover:text-mec-pure lg:grid"
                  >
                    <ChevronDown
                      className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
                      aria-hidden
                    />
                  </button>
                )}
              </div>
              {c.children.length > 0 && (
                <ul
                  id={panelId}
                  className={cn(
                    "absolute top-full hidden w-72 rounded-b-md border border-black/10 bg-mec-pure py-2 text-mec-ink shadow-[var(--shadow-card)]",
                    // The last two would run off the right edge.
                    i >= categories.length - 2 ? "right-0" : "left-0",
                    open && "lg:block",
                  )}
                >
                  {c.children.map((k) => (
                    <li key={k.id}>
                      <Link
                        href={href(k.slug)}
                        onClick={close}
                        aria-current={k.slug === slug ? "page" : undefined}
                        className={cn(
                          "flex items-baseline justify-between gap-3 px-5 py-2 text-sm transition-colors hover:bg-mec-mist hover:text-mec-red",
                          k.slug === slug ? "font-semibold text-mec-red" : "text-mec-ink/80",
                        )}
                      >
                        {k.name}
                        <span className="text-xs tabular-nums text-mec-ink/60">{k.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
