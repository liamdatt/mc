"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ListFilter } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CategoryNode } from "@/lib/products";

const href = (slug: string) => `/products/all?category=${encodeURIComponent(slug)}`;

/**
 * Category list beside the products: each main category expands to its
 * subcategories, with product counts. The page keys this by the active
 * category, so navigating reopens the right group. Below `lg` the whole list
 * folds behind a button. Links drop `q`, so picking a category clears a search.
 */
export function CategorySidebar({
  categories,
  activeSlug,
  className,
}: {
  categories: CategoryNode[];
  activeSlug?: string;
  className?: string;
}) {
  const activeParent = categories.find(
    (c) => c.slug === activeSlug || c.children.some((k) => k.slug === activeSlug),
  );
  const [openId, setOpenId] = useState<number | null>(activeParent?.id ?? null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const total = categories.reduce((sum, c) => sum + c.count, 0);

  const row = "flex flex-1 items-baseline justify-between gap-3 py-2.5 text-sm transition-colors hover:text-mec-red";
  const count = "text-xs tabular-nums text-mec-ink/60";

  return (
    <nav aria-label="Product categories" className={className} data-lenis-prevent>
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-expanded={mobileOpen}
        aria-controls="category-list"
        className="flex w-full items-center justify-between rounded-sm border border-black/15 px-4 py-3 text-sm font-semibold text-mec-ink lg:hidden"
      >
        <span className="flex items-center gap-2">
          <ListFilter className="h-4 w-4 text-mec-red" aria-hidden />
          Browse categories
        </span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", mobileOpen && "rotate-180")}
          aria-hidden
        />
      </button>

      <div id="category-list" className={cn("mt-3 lg:mt-0 lg:block", !mobileOpen && "hidden")}>
        <h2 className="hidden border-b-2 border-mec-red pb-3 text-sm font-semibold uppercase tracking-[0.1em] text-mec-ink lg:block">
          Categories
        </h2>
        <ul className="divide-y divide-black/10">
          <li>
            <Link
              href="/products/all"
              aria-current={!activeSlug ? "page" : undefined}
              className={cn(row, "pr-9", !activeSlug ? "font-semibold text-mec-red" : "text-mec-ink")}
            >
              All products <span className={count}>{total}</span>
            </Link>
          </li>
          {categories.map((c) => {
            const open = openId === c.id;
            const panelId = `subcategories-${c.id}`;
            return (
              <li key={c.id}>
                <div className="flex items-center gap-1">
                  <Link
                    href={href(c.slug)}
                    aria-current={c.slug === activeSlug ? "page" : undefined}
                    className={cn(
                      row,
                      c.id === activeParent?.id ? "font-semibold text-mec-red" : "text-mec-ink",
                      c.children.length === 0 && "pr-9",
                    )}
                  >
                    {c.name} <span className={count}>{c.count}</span>
                  </Link>
                  {c.children.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : c.id)}
                      aria-expanded={open}
                      aria-controls={panelId}
                      aria-label={`${open ? "Hide" : "Show"} ${c.name} subcategories`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-sm text-mec-ink/60 transition-colors hover:bg-mec-mist hover:text-mec-red"
                    >
                      <ChevronDown
                        className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
                        aria-hidden
                      />
                    </button>
                  )}
                </div>
                {c.children.length > 0 && (
                  <ul id={panelId} hidden={!open} className="mb-3 border-l border-black/10 pl-4">
                    {c.children.map((k) => {
                      const active = k.slug === activeSlug;
                      return (
                        <li key={k.id}>
                          <Link
                            href={href(k.slug)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex items-baseline justify-between gap-3 py-1.5 pr-9 text-[13px] leading-snug transition-colors hover:text-mec-red",
                              active ? "font-semibold text-mec-red" : "text-mec-ink/75",
                            )}
                          >
                            {k.name} <span className={count}>{k.count}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
