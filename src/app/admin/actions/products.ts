"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, products } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { builtInImage, ensureCatalog } from "@/lib/catalog";
import { findClaims, claimError } from "@/lib/claims";
import { getVerifiedClaims } from "@/lib/settings";
import { slugify } from "@/lib/content";
import { mediaKey } from "@/lib/social-media";
import { businesses, isSlug, type Slug } from "@/config/businesses";
import { attempt } from "./attempt";
import { done, num, str } from "./util";

const list = (slug: Slug) => `/admin/products?business=${slug}`;

export async function saveProduct(form: FormData) {
  await requireUser();
  return attempt(async () => {
    const slug = str(form, "business"), id = Number(form.get("id")) || 0;
    if (!isSlug(slug)) throw new Error("Choose a category.");
    await ensureCatalog(slug);
    const bId = await businessId(slug);
    const name = str(form, "name").slice(0, 120), group = str(form, "group");
    if (name.length < 2) throw new Error("Give the product a name.");
    if (!businesses[slug].categories.some((c) => c.id === group)) throw new Error("Choose the product type.");
    const moq = num(form, "moq"), position = num(form, "position");
    if (moq != null && (!Number.isInteger(moq) || moq < 1 || moq > 10_000_000)) throw new Error("The minimum order is a whole number above zero.");
    if (position != null && (!Number.isInteger(position) || Math.abs(position) > 100_000)) throw new Error("The order number is a whole number.");
    const [old] = id ? await db.select().from(products).where(and(eq(products.id, id), eq(products.businessId, bId))) : [];
    if (id && !old) throw new Error("That product no longer exists.");
    const image = str(form, "image");
    if (image && image !== old?.image && !mediaKey(image)) throw new Error("Upload the photo with the button.");
    const values = {
      name, group, tagline: str(form, "tagline").slice(0, 200), material: str(form, "material").slice(0, 200), weight: str(form, "weight").slice(0, 80) || null,
      options: str(form, "options").slice(0, 600), finishes: str(form, "finishes").split(/[,\n]/).map((f) => f.trim().slice(0, 80)).filter(Boolean).slice(0, 20),
      image: image || null, moq, price: str(form, "price").slice(0, 120) || null, visible: form.get("visible") === "on",
    };
    // Product text is public, so certification words need to be confirmed first.
    const claims = findClaims([values.name, values.tagline, values.material, values.options, values.price ?? "", ...values.finishes].join("\n"), await getVerifiedClaims());
    if (claims.length) throw new Error(claimError(claims));
    if (old) await db.update(products).set({ ...values, position: position ?? old.position, updatedAt: new Date() }).where(eq(products.id, old.id));
    else {
      const taken = new Set((await db.select({ key: products.key }).from(products).where(eq(products.businessId, bId))).map((r) => r.key));
      const base = slugify(name);
      let key = base;
      // "category" is already part of the website's addresses, and a shipped photo belongs to its own product.
      for (let n = 2; taken.has(key) || key === "category" || builtInImage(slug, key); n++) key = `${base}-${n}`;
      const [{ last }] = await db.select({ last: sql<number>`coalesce(max(${products.position}), -1)::int` }).from(products).where(eq(products.businessId, bId));
      await db.insert(products).values({ ...values, businessId: bId, key, position: position ?? last + 1 });
    }
    return [list(slug), old ? `${name} saved.` : `${name} added${values.visible ? " to the website" : ", hidden"}.`];
  });
}

export async function showProduct(form: FormData) {
  await requireUser();
  const slug = str(form, "business");
  if (!isSlug(slug)) done("/admin/products", "Choose a category.", true);
  const visible = str(form, "visible") === "1";
  const [p] = await db.update(products).set({ visible, updatedAt: new Date() }).where(eq(products.id, Number(form.get("id")) || 0)).returning({ name: products.name });
  revalidatePath("/", "layout");
  done(list(slug), p ? `${p.name} is now ${visible ? "on the website" : "hidden"}.` : "That product no longer exists.", !p);
}

export async function deleteProduct(form: FormData) {
  await requireUser("owner");
  const slug = str(form, "business");
  if (!isSlug(slug)) done("/admin/products", "Choose a category.", true);
  const [p] = await db.delete(products).where(eq(products.id, Number(form.get("id")) || 0)).returning({ name: products.name });
  revalidatePath("/", "layout");
  done(list(slug), p ? `${p.name} deleted.` : "That product no longer exists.", !p);
}
