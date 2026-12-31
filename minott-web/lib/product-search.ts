// Word-by-word product search, shared by the catalog page and the public API
// (which the chat assistant uses). Prisma-free and pure so it can be checked in
// isolation (scripts/check-product-search.ts). The catalog is a few hundred
// products, so matching in memory is cheaper than it is in SQLite LIKE clauses.

type SearchableVariant = {
  sku: string;
  size: string | null;
  packType: string;
  label: string | null;
  volume: string | null;
  packSize: string | null;
};

export type SearchableProduct = {
  name: string;
  shortDescription: string | null;
  description: string | null;
  color: string | null;
  industry: string | null;
  category: { name: string; parent?: { name: string } | null };
  variants: SearchableVariant[];
};

const STOP_WORDS = new Set(["a", "an", "and", "for", "of", "or", "the", "to", "with", "w", "&", "-"]);

/** Words customers use interchangeably with the ones in the catalog. */
const SYNONYM_GROUPS = [
  ["trash", "garbage", "waste"],
  ["sanitiser", "sanitizer"],
  ["grey", "gray"],
  ["liter", "litre"],
];

const LITRES_PER_GALLON = 3.785;
const UNIT = "(ml|millilit(?:er|re)s?|gallons?|gals?|lit(?:er|re)s?|ltrs?|l)";
const VOLUME = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*-?\\s*${UNIT}(?![a-z0-9])`, "g");

type Volume = { litres: number; gallons: boolean };

function toVolume(amount: string, unit: string): Volume {
  const n = Number(amount);
  if (unit.startsWith("ml") || unit.startsWith("milli")) return { litres: n / 1000, gallons: false };
  if (unit.startsWith("gal")) return { litres: n * LITRES_PER_GALLON, gallons: true };
  return { litres: n, gallons: false };
}

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[”“″]/g, '"')
    .replace(/(\d)\s*(?:inches|inch|in)(?![a-z0-9])/g, '$1"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractVolumes(text: string): Volume[] {
  return [...text.matchAll(VOLUME)].map((m) => toVolume(m[1], m[2]));
}

/**
 * Gallon sizes are sold as rounded litre packs (1 gal = 4 L, 5 gal = 19 L,
 * 55 gal = 208.5 L), so allow for that rounding when either side is gallons.
 */
function sameVolume(wanted: Volume, have: Volume): boolean {
  const tolerance = wanted.gallons !== have.gallons ? 0.07 : 0.01;
  return Math.abs(wanted.litres - have.litres) <= wanted.litres * tolerance;
}

/** Trim a plural so "dusters" finds "Duster" and "brushes" finds "Brush". */
function singular(word: string): string {
  if (word.length < 4 || /\d/.test(word) || !word.endsWith("s") || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return word.slice(0, -3);
  if (/(?:s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.slice(0, -1);
}

type ParsedQuery = { phrase: string; words: string[][]; volumes: Volume[] };

function parseQuery(q: string): ParsedQuery {
  const phrase = normalise(q);
  const volumes = extractVolumes(phrase);
  let rest = phrase.replace(VOLUME, " ");
  // "gallon of bleach" with no number means one gallon.
  rest = rest.replace(/(^|\s)gallons?(?=\s|$)/g, () => {
    volumes.push({ litres: LITRES_PER_GALLON, gallons: true });
    return " ";
  });
  const words = rest
    .split(/[\s,;/()]+/)
    .filter((w) => w && !STOP_WORDS.has(w))
    .map(singular)
    .map((w) => SYNONYM_GROUPS.find((g) => g.includes(w)) ?? [w]);
  return { phrase, words, volumes };
}

type Field = { text: string; weight: number };

function contains(text: string, word: string): boolean {
  if (word.length >= 4 && !/^\d/.test(word)) return text.includes(word);
  // Short words and numbers must start a word: "bag" is inside "garbage", "20" inside "1200".
  for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + 1)) {
    const before = text[i - 1];
    const after = text[i + word.length];
    const startsWord = !before || !/[a-z0-9.]/.test(before);
    const endsNumber = !/^\d+$/.test(word) || !after || !/[0-9.]/.test(after);
    if (startsWord && endsNumber) return true;
  }
  return false;
}

function buildFields(p: SearchableProduct): { fields: Field[]; volumes: Volume[] } {
  const join = (...parts: (string | null | undefined)[]) => {
    const text = normalise(parts.filter(Boolean).join(" | "));
    // Index hyphenated names both ways: "Step-On" and "step on".
    return text.includes("-") ? `${text} | ${text.replace(/-/g, " ")}` : text;
  };
  const name = join(p.name);
  const variants = join(
    ...p.variants.flatMap((v) => [v.sku, v.size, v.label, v.volume, v.packSize, v.packType]),
  );
  return {
    fields: [
      { text: name, weight: 10 },
      { text: join(p.category.name), weight: 5 },
      { text: variants, weight: 4 },
      { text: join(p.shortDescription, p.color, p.industry), weight: 2 },
      { text: join(p.category.parent?.name, p.description), weight: 1 },
    ],
    volumes: extractVolumes(`${name} | ${variants}`),
  };
}

export type SearchResult<T> = {
  products: T[];
  /** True when nothing came in the requested size, so size was ignored. */
  sizeRelaxed: boolean;
};

/**
 * Products matching every word of `q` (in any order, singular or plural),
 * best match first. A size in the query must match one of the pack sizes; if
 * that leaves nothing, the size is dropped rather than showing no results.
 */
export function searchProducts<T extends SearchableProduct>(products: T[], q: string): SearchResult<T> {
  const { phrase, words, volumes } = parseQuery(q);
  if (words.length === 0 && volumes.length === 0) {
    return { products: phrase ? [] : products, sizeRelaxed: false };
  }

  const scored: { product: T; score: number; sizeOk: boolean }[] = [];
  for (const product of products) {
    const { fields, volumes: have } = buildFields(product);
    let score = 0;
    const allWords = words.every((alternatives) => {
      const best = fields.find((f) => alternatives.some((w) => contains(f.text, w)));
      if (!best) return false;
      score += best.weight;
      return true;
    });
    if (!allWords) continue;
    if (fields[0].text.includes(phrase)) score += 20;
    scored.push({
      product,
      score,
      sizeOk: volumes.every((v) => have.some((h) => sameVolume(v, h))),
    });
  }

  const exact = scored.filter((s) => s.sizeOk);
  // A size on its own ("19 L") has nothing left to relax to.
  const sizeRelaxed = exact.length === 0 && scored.length > 0 && words.length > 0;
  const hits = sizeRelaxed ? scored : exact;
  hits.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));
  return { products: hits.map((h) => h.product), sizeRelaxed };
}
