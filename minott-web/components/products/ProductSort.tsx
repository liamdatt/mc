"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function ProductSort({ searching = false }: { searching?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Search results default to best match; browsing defaults to A–Z.
  const sort = searchParams.get("sort");
  const current = sort === "za" || sort === "az" ? sort : searching ? "best" : "az";

  return (
    <label className="flex items-center gap-2 text-sm text-mec-ink/70">
      <span className="hidden sm:inline">Sort by:</span>
      <select
        value={current}
        onChange={(e) => {
          const params = new URLSearchParams(searchParams.toString());
          if (e.target.value === "best") params.delete("sort");
          else params.set("sort", e.target.value);
          router.push(`${pathname}?${params.toString()}`, { scroll: false });
        }}
        className="rounded-sm border border-black/15 bg-mec-pure px-3 py-1.5 text-sm font-semibold text-mec-ink outline-none focus:border-mec-red"
      >
        {searching && <option value="best">Best match</option>}
        <option value="az">A – Z</option>
        <option value="za">Z – A</option>
      </select>
    </label>
  );
}
