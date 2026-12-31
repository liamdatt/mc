// Quick assertions for lib/product-search.ts: npx tsx scripts/check-product-search.ts
import assert from "node:assert/strict";
import { searchProducts, type SearchableProduct } from "../lib/product-search";

function product(name: string, sizes: string[], sub: string, main: string): SearchableProduct {
  return {
    name,
    shortDescription: null,
    description: null,
    color: null,
    industry: null,
    category: { name: sub, parent: { name: main } },
    variants: sizes.map((size, i) => ({
      sku: `${name.slice(0, 3).toUpperCase()}-${i}`,
      size,
      packType: "Each",
      label: null,
      volume: null,
      packSize: null,
    })),
  };
}

const CATALOG = [
  product("5% Sunbrite Bleach", ["4 L", "19 L", "208.5 L"], "Disinfectants & Sanitizers", "Chemicals"),
  product("Ceiling Duster w Handle", [""], "Dusters & Dustpans", "Cleaning Tools"),
  product("Sunbrite Floor Cleaner", ["1 L", "4 L"], "Floor & Carpet Care", "Chemicals"),
  product("Lens Cleaner", ["500 mL"], "Glass & Window Cleaning", "Cleaning Tools"),
  product('Red Floor Pad', ['20"'], "Floor Pads & Accessories", "Cleaning Tools"),
  product("Step-On Bin", ["87 L"], "Step-On Bins", "Bins"),
  product("Metal Garbage Can", ["30 L"], "Standard Waste Bins", "Bins"),
  product("Jumbo Roll", ["1200 pcs"], "Toilet Tissue", "Paper Products"),
  product("Heavy Duty Garbage Bag", ["36x48"], "Garbage Bags & Liners", "Bins"),
];
const names = (q: string) => searchProducts(CATALOG, q).products.map((p) => p.name);

assert.deepEqual(names("dusters"), ["Ceiling Duster w Handle"]);
assert.deepEqual(names("floor cleaner"), ["Sunbrite Floor Cleaner"]);
assert.deepEqual(names("cleaner floor"), ["Sunbrite Floor Cleaner"]);
for (const q of ["bleach 5 gallon", "5 gal bleach", "bleach 19L", "bleach 19 litres", "gallon of bleach"]) {
  assert.deepEqual(searchProducts(CATALOG, q), { products: [CATALOG[0]], sizeRelaxed: false }, q);
}
assert.deepEqual(searchProducts(CATALOG, "bleach 10 gallon"), { products: [CATALOG[0]], sizeRelaxed: true });
assert.deepEqual(names("0.5 L cleaner"), ["Lens Cleaner"]);
assert.deepEqual(names("20 inch pads"), ["Red Floor Pad"]);
assert.deepEqual(names("step on bin"), ["Step-On Bin"]);
assert.deepEqual(names("toilet paper"), ["Jumbo Roll"]);
assert.deepEqual(names("trash bags"), ["Heavy Duty Garbage Bag"]);
assert.deepEqual(names("bag"), ["Heavy Duty Garbage Bag"]);
assert.deepEqual(names("20"), ["Red Floor Pad"]);
assert.deepEqual(names("unobtainium"), []);
assert.equal(names("  ").length, CATALOG.length);
console.log("product-search: ok");
