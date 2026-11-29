import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, products, businesses as businessRows } from "@/db";
import { requireUser } from "@/lib/auth";
import { categoryName, pickCategory } from "@/lib/categories";
import { builtInImage } from "@/lib/catalog";
import { getFacts } from "@/lib/settings";
import { businesses, type Slug } from "@/config/businesses";
import { deleteProduct, saveProduct } from "../../../actions/products";
import ActionForm from "@/components/admin/ActionForm";
import ImageField from "@/components/admin/ImageField";
import Submit from "@/components/admin/Submit";
import { Title } from "@/components/admin/ui";

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ business?: string }> }) {
  const user = await requireUser();
  const raw = (await params).id, isNew = raw === "new", id = Number(raw);
  if (!isNew && (!Number.isInteger(id) || id < 1)) notFound();
  const [row] = isNew ? [] : await db.select({ p: products, slug: businessRows.slug }).from(products).innerJoin(businessRows, eq(businessRows.id, products.businessId)).where(eq(products.id, id));
  if (!isNew && !row) notFound();
  const slug = (row?.slug as Slug) ?? pickCategory((await searchParams).business) ?? "clothing";
  const p = row?.p, facts = await getFacts(slug);
  return (
    <>
      <Link href={`/admin/products?business=${slug}`} className="a-muted">← {categoryName(slug)} products</Link>
      <Title>{p ? p.name : `New ${categoryName(slug).toLowerCase()} product`}</Title>
      <section className="a-card a-narrow">
        <ActionForm action={saveProduct} submit={p ? "Save product" : "Add product"} key={p ? String(p.updatedAt) : slug}>
          <input type="hidden" name="business" value={slug} />
          {p && <input type="hidden" name="id" value={p.id} />}
          <ImageField business={slug} initial={p?.image ?? ""} fallback={p ? builtInImage(slug, p.key) : undefined} />
          <div className="a-row">
            <label>Product name<input name="name" defaultValue={p?.name} required maxLength={120} /></label>
            <label>Product type<select name="group" defaultValue={p?.group}>{businesses[slug].categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          </div>
          <label>One line about it<input name="tagline" defaultValue={p?.tagline} maxLength={200} /></label>
          <div className="a-row">
            <label>{slug === "clothing" ? "Fabric" : "Material"}<input name="material" defaultValue={p?.material} maxLength={200} /></label>
            {slug === "clothing" ? <label>Weight<input name="weight" defaultValue={p?.weight ?? ""} maxLength={80} placeholder="For example 180 to 240 gsm" /></label> : <input type="hidden" name="weight" value={p?.weight ?? ""} />}
          </div>
          <label>Options the buyer can choose<textarea name="options" rows={2} defaultValue={p?.options} maxLength={600} /></label>
          <label>Finishing choices, separated by commas<input name="finishes" defaultValue={p?.finishes.join(", ")} /></label>
          <div className="a-row">
            <label>Minimum order (empty uses {facts.moq})<input name="moq" type="number" min={1} defaultValue={p?.moq ?? ""} /></label>
            <label>Price shown (empty uses the category price)<input name="price" defaultValue={p?.price ?? ""} placeholder="USD 4 to 6 per piece" maxLength={120} /></label>
            <label>Place in the list (lower shows first)<input name="position" type="number" defaultValue={p?.position ?? ""} /></label>
          </div>
          <label className="a-check"><input type="checkbox" name="visible" defaultChecked={p?.visible ?? true} /> Show on the website</label>
        </ActionForm>
      </section>
      {p && user.role === "owner" && (
        <details className="a-card a-narrow"><summary>Delete this product</summary>
          <p className="a-muted">Hiding keeps the product for later. Deleting removes it for good.</p>
          <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="business" value={slug} /><Submit className="a-btn danger" confirm={`Delete ${p.name} for good?`}>Delete product</Submit></form>
        </details>
      )}
    </>
  );
}
