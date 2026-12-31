"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AddToQuoteButton } from "@/components/quote/AddToQuoteButton";
import {
  CustomLogoField,
  EMPTY_LOGO_STATE,
  logoBlocksAdd,
  type CustomLogoState,
} from "./CustomLogoField";
import { isLogoCategory } from "@/lib/quote-logos-shared";

/** A live deal badge already filtered down to one product by the server page.
 *  `variantId: null` means the badge applies to the whole product. */
export type ProductDealBadge = { variantId: number | null; label: string };

export type SelectableVariant = {
  id: number;
  sku: string;
  size: string | null;
  packType: string;
  label: string | null;
  imagePath: string | null;
};

type Props = {
  listing: {
    id: number;
    slug: string;
    name: string;
    imagePath: string;
    categorySlug: string;
    parentCategorySlug: string | null;
  };
  variants: SelectableVariant[];
  /** Heading for the option pills — e.g. "Size", "Scent". Defaults to "Size". */
  optionLabel?: string | null;
  /** Controlled: the currently-selected variant (owned by the parent so the
   *  hero image and other UI can react to the same selection). */
  selected: SelectableVariant;
  onSelect: (variant: SelectableVariant) => void;
  /** Live deal badges for this product (pre-filtered by the server page). */
  dealBadges?: ProductDealBadge[];
};

const pill =
  "rounded-full border px-4 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
const pillOn = "border-mec-red bg-mec-red text-mec-pure";
const pillOff = "border-mec-mist text-mec-ink hover:border-mec-ink";
const groupLabel =
  "mb-2 font-mono text-xs uppercase tracking-[0.12em] text-mec-graphite";

export function VariantSelector({
  listing,
  variants,
  optionLabel,
  selected,
  onSelect,
  dealBadges = [],
}: Props) {
  const [qtyDraft, setQtyDraft] = useState("1");
  const [logoState, setLogoState] = useState<CustomLogoState>(EMPTY_LOGO_STATE);
  const offersLogo = isLogoCategory(listing.categorySlug, listing.parentCategorySlug);
  const clampQty = (n: number) =>
    Number.isFinite(n) ? Math.min(999, Math.max(1, Math.floor(n))) : 1;
  // Empty draft counts as 1; the draft is only normalised on blur/Enter.
  const qty = clampQty(parseInt(qtyDraft, 10));
  const stepQty = (delta: number) => setQtyDraft(String(clampQty(qty + delta)));
  const sizeHeading = optionLabel?.trim() || "Size";
  const sizes = useMemo(
    () => [...new Set(variants.map((v) => v.size).filter((s): s is string => !!s))],
    [variants],
  );
  const packTypes = useMemo(
    () => [...new Set(variants.map((v) => v.packType))],
    [variants],
  );

  const size = selected.size;
  const packType = selected.packType;

  const variantFor = (s: string | null, p: string) =>
    variants.find((v) => (v.size ?? null) === s && v.packType === p);
  const comboExists = (s: string | null, p: string) => !!variantFor(s, p);

  // A size pill is marked when ANY SKU of that size carries a variant-scoped deal.
  const sizeHasDeal = (s: string) =>
    dealBadges.some(
      (b) =>
        b.variantId != null &&
        variants.some((v) => (v.size ?? null) === s && v.id === b.variantId),
    );

  // A pack-type pill is marked when ANY SKU of that pack type carries a variant-scoped deal.
  const packHasDeal = (p: string) =>
    dealBadges.some(
      (b) =>
        b.variantId != null &&
        variants.some((v) => v.packType === p && v.id === b.variantId),
    );

  // Next to the SKU line we only surface the SKU-scoped badge — the
  // product-level one already sits beside the title.
  const selectedSkuBadge =
    dealBadges.find((b) => b.variantId === selected.id) ?? null;

  function pickSize(s: string) {
    // Keep the current pack type if this size offers it, else snap to the first
    // available pack for that size — so the selection never lands on a missing combo.
    const next =
      variantFor(s, packType) ??
      packTypes.map((p) => variantFor(s, p)).find(Boolean) ??
      variants.find((v) => (v.size ?? null) === s);
    if (next) onSelect(next);
  }

  function pickPack(p: string) {
    const next = variantFor(size, p);
    if (next) onSelect(next);
  }

  return (
    <div className="flex flex-col gap-5">
      {sizes.length > 1 && (
        <div role="group" aria-label={sizeHeading}>
          <p className={groupLabel}>{sizeHeading}</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => pickSize(s)}
                aria-pressed={size === s}
                className={`${pill} ${size === s ? pillOn : pillOff}`}
              >
                {s}
                {sizeHasDeal(s) && (
                  <span
                    className={`ml-1.5 rounded-pill px-1.5 text-[9px] font-bold ${
                      size === s ? "bg-mec-pure/20" : "bg-mec-red/10 text-mec-red"
                    }`}
                  >
                    DEAL
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {packTypes.length > 1 && (
        <div role="group" aria-label="Pack">
          <p className={groupLabel}>Pack</p>
          <div className="flex flex-wrap gap-2">
            {packTypes.map((p) => {
              const disabled = !comboExists(size, p);
              return (
                <button
                  key={p}
                  type="button"
                  disabled={disabled}
                  onClick={() => pickPack(p)}
                  aria-pressed={packType === p}
                  className={`${pill} ${packType === p ? pillOn : pillOff}`}
                >
                  {p}
                  {packHasDeal(p) && (
                    <span
                      className={`ml-1.5 rounded-pill px-1.5 text-[9px] font-bold ${
                        packType === p ? "bg-mec-pure/20" : "bg-mec-red/10 text-mec-red"
                      }`}
                    >
                      DEAL
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="flex flex-wrap items-center gap-2 font-mono text-sm text-mec-ink/50">
        <span>
          SKU: {selected.sku}
          {selected.label ? ` · ${selected.label}` : ""}
        </span>
        {selectedSkuBadge && (
          <span className="inline-flex items-center rounded-pill bg-mec-red px-2.5 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.12em] text-mec-pure">
            {selectedSkuBadge.label}
          </span>
        )}
      </p>

      {offersLogo && <CustomLogoField value={logoState} onChange={setLogoState} />}

      <div className="flex flex-wrap items-stretch gap-3">
        <div
          role="group"
          aria-label="Quantity selector"
          className="inline-flex items-stretch border border-black/15"
        >
          <button
            type="button"
            onClick={() => stepQty(-1)}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
            className="px-3 text-mec-ink transition-colors hover:text-mec-red disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden />
          </button>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={qtyDraft}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "" || /^\d{1,4}$/.test(v)) setQtyDraft(v);
            }}
            onBlur={() => setQtyDraft(String(qty))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                setQtyDraft(String(qty));
              }
            }}
            aria-label="Quantity"
            className="w-14 border-x border-black/15 bg-transparent text-center text-sm font-semibold text-mec-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => stepQty(1)}
            disabled={qty >= 999}
            aria-label="Increase quantity"
            className="px-3 text-mec-ink transition-colors hover:text-mec-red disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <AddToQuoteButton
          quantity={qty}
          logo={offersLogo && logoState.enabled ? logoState.logo ?? undefined : undefined}
          disabled={offersLogo && logoBlocksAdd(logoState)}
          product={{
            productId: listing.id,
            variantId: selected.id,
            slug: listing.slug,
            name: listing.name,
            sku: selected.sku,
            variantLabel: selected.label ?? "",
            imagePath: selected.imagePath ?? listing.imagePath,
            categorySlug: listing.categorySlug,
          }}
        />
      </div>
    </div>
  );
}
