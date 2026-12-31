// Moves the catalog into the client's main category / subcategory structure
// (prisma/data/catalog-structure.ts). It only creates and arranges categories
// and re-files products: names, images, variants, deals and IDs are untouched,
// so portal edits, quotes and promotions survive.
//
// bootstrap.ts runs it once per database. `npm run setup:catalog` runs it after
// a full reset, because the older data modules use the previous flat categories.
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";
import { CATALOG_STRUCTURE } from "../prisma/data/catalog-structure";
import { CATEGORY_ALIASES } from "../lib/category-aliases";

const dbUrl =
  process.env.DATABASE_URL?.replace("file:", "") ??
  path.join(process.cwd(), "prisma/app.db");
const adapter = new PrismaBetterSqlite3({ url: dbUrl });
const db = new PrismaClient({ adapter, log: ["error"] });

export const STRUCTURE_MARKER_KEY = "catalogStructure2026-12";

/** All or nothing, and stamps the marker in the same transaction. */
export async function applyCatalogStructure() {
  await db.$transaction(
    async (tx) => {
      const [products, variants] = await Promise.all([
        tx.product.findMany({ select: { id: true, slug: true } }),
        tx.productVariant.findMany({ select: { sku: true, productId: true } }),
      ]);
      const bySlug = new Map(products.map((p) => [p.slug, p.id]));
      const bySku = new Map(variants.map((v) => [v.sku, v.productId]));
      const missing: string[] = [];
      let filed = 0;

      for (const [mainOrder, main] of CATALOG_STRUCTURE.entries()) {
        const fields = {
          name: main.name,
          description: main.description,
          sortOrder: mainOrder,
          parentId: null,
        };
        const { id: parentId } = await tx.category.upsert({
          where: { slug: main.slug },
          update: fields,
          create: { slug: main.slug, ...fields },
        });
        for (const [order, sub] of main.subcategories.entries()) {
          const subFields = { name: sub.name, sortOrder: order, parentId };
          const { id: categoryId } = await tx.category.upsert({
            where: { slug: sub.slug },
            update: subFields,
            create: { slug: sub.slug, ...subFields },
          });
          const ids: number[] = [];
          for (const [slug, sku] of sub.products) {
            const id = bySlug.get(slug) ?? bySku.get(sku);
            if (id === undefined) missing.push(slug);
            else ids.push(id);
          }
          const { count } = await tx.product.updateMany({
            where: { id: { in: ids } },
            data: { categoryId },
          });
          filed += count;
        }
      }

      // Retire the old flat categories. Anything the spreadsheet didn't list
      // moves to the category that replaced them, and so do promotions.
      for (const [oldSlug, newSlug] of Object.entries(CATEGORY_ALIASES)) {
        const old = await tx.category.findUnique({ where: { slug: oldSlug }, select: { id: true } });
        if (!old) continue;
        const target = await tx.category.findUniqueOrThrow({
          where: { slug: newSlug },
          select: { id: true },
        });
        const move = { where: { categoryId: old.id }, data: { categoryId: target.id } };
        await tx.product.updateMany(move);
        await tx.promotion.updateMany(move);
        await tx.category.updateMany({ where: { parentId: old.id }, data: { parentId: target.id } });
        await tx.category.delete({ where: { id: old.id } });
      }

      const unfiled = await tx.product.findMany({
        where: { category: { parentId: null } },
        select: { slug: true, category: { select: { slug: true } } },
      });
      const value = new Date().toISOString();
      await tx.setting.upsert({
        where: { key: STRUCTURE_MARKER_KEY },
        update: { value },
        create: { key: STRUCTURE_MARKER_KEY, value },
      });

      console.log(`[catalog-structure] Filed ${filed} products into subcategories.`);
      if (missing.length)
        console.warn(`[catalog-structure] Listed but not in this database: ${missing.join(", ")}`);
      if (unfiled.length)
        console.warn(
          `[catalog-structure] Not in the spreadsheet, left on the main category: ${unfiled
            .map((p) => `${p.category.slug}/${p.slug}`)
            .join(", ")}`,
        );
    },
    { timeout: 60_000 },
  );
}

if (require.main === module) {
  applyCatalogStructure()
    .then(() => db.$disconnect())
    .catch(async (e) => {
      console.error(e);
      await db.$disconnect();
      process.exit(1);
    });
}
