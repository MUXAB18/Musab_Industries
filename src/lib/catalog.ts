// Website products. The list shipped with the code is used until a category is first opened in Admin > Products;
// from then on the database is the only source for that category.
import { and, asc, eq } from "drizzle-orm";
import { db, products, settings, businesses as businessRows } from "@/db";
import { businesses, type CatalogProduct, type Slug } from "@/config/businesses";
import { products as garments, type Category as GarmentGroup } from "@/content/products";
import type { Garment } from "@/components/GarmentImage";
import { businessId } from "./leads";
import { getFacts } from "./settings";

export type SiteProduct = CatalogProduct & { weight?: string; moq?: number; price?: string };
export type ProductRow = typeof products.$inferSelect;

const marker = (slug: Slug) => `catalog:${slug}`;
/** The photo that ships with the code, used while no other has been uploaded. */
export const builtInImage = (slug: Slug, key: string) =>
  slug === "clothing" ? (garments.some((g) => g.id === key) ? `/${key}-front.webp` : undefined) : businesses[slug].products.find((p) => p.id === key)?.image;

async function shipped(slug: Slug): Promise<SiteProduct[]> {
  const own = (await getFacts(slug)).products;
  return businesses[slug].products.map((p) => ({ ...p, ...(slug === "clothing" ? weightOf(p.id) : {}), ...own[p.id] }));
}
function weightOf(id: string) {
  const g = garments.find((x) => x.id === id);
  return g ? { material: g.fabric, weight: g.weight } : {};
}

const toSite = (slug: Slug) => (r: ProductRow): SiteProduct => ({
  id: r.key, name: r.name, category: r.group, tagline: r.tagline, material: r.material, weight: r.weight ?? undefined, options: r.options, finishes: r.finishes,
  image: r.image ?? builtInImage(slug, r.key), moq: r.moq ?? undefined, price: r.price ?? undefined,
});

const managed = async (slug: Slug) => (await db.select({ key: settings.key }).from(settings).where(eq(settings.key, marker(slug)))).length > 0;
const rowsOf = (slug: Slug) => db.select({ p: products }).from(products).innerJoin(businessRows, eq(businessRows.id, products.businessId));

/** What the website shows. Falls back to the shipped list if the database cannot be reached. */
export async function getProducts(slug: Slug): Promise<SiteProduct[]> {
  try {
    if (!(await managed(slug))) return await shipped(slug);
    const rows = await rowsOf(slug).where(and(eq(businessRows.slug, slug), eq(products.visible, true))).orderBy(asc(products.position), asc(products.id));
    return rows.map((r) => toSite(slug)(r.p));
  } catch { return shipped(slug); }
}

/** Copies the shipped list into the database once, with any minimum and price already entered in Settings. */
export async function ensureCatalog(slug: Slug) {
  if (await managed(slug)) return;
  const [bId, list] = await Promise.all([businessId(slug), shipped(slug)]);
  await db.transaction(async (tx) => {
    if (list.length) await tx.insert(products).values(list.map((p, position) => ({
      businessId: bId, key: p.id, group: p.category, name: p.name, tagline: p.tagline, material: p.material, weight: p.weight ?? null,
      options: p.options, finishes: p.finishes, moq: p.moq ?? null, price: p.price ?? null, position,
    }))).onConflictDoNothing();
    await tx.insert(settings).values({ key: marker(slug), value: { at: new Date().toISOString() } }).onConflictDoNothing();
  });
}

/** Everything in a category, hidden products too, for the admin panel. */
export async function adminProducts(slug: Slug) {
  await ensureCatalog(slug);
  return (await rowsOf(slug).where(eq(businessRows.slug, slug)).orderBy(asc(products.position), asc(products.id))).map((r) => r.p);
}

/** The clothing catalogue page also needs the colour and view settings that come with the built-in garments. */
export async function clothingGarments(): Promise<Garment[]> {
  return (await getProducts("clothing")).map((p) => {
    const base = garments.find((g) => g.id === p.id);
    const photo = p.image && p.image !== builtInImage("clothing", p.id) ? p.image : undefined;
    // An uploaded photo replaces the built-in pictures, so their colour tinting no longer applies.
    const looks = base && !photo ? { tint: base.tint, tint2: base.tint2, colors: base.colors, trimColors: base.trimColors, fixed: base.fixed } : {};
    return { ...looks, id: p.id, name: p.name, category: p.category as GarmentGroup, tagline: p.tagline, fabric: p.material, weight: p.weight ?? "", decoration: p.finishes, options: p.options, photo, drawn: !base && !photo };
  });
}
