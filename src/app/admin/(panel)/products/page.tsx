import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, categoryName, pickCategory } from "@/lib/categories";
import { adminProducts, builtInImage } from "@/lib/catalog";
import { getFacts } from "@/lib/settings";
import { businesses, to, type Slug } from "@/config/businesses";
import { showProduct } from "../../actions/products";
import CategoryTabs from "@/components/admin/CategoryTabs";
import Icon from "@/components/admin/icons";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

async function load(slug: Slug) {
  const [list, facts] = await Promise.all([adminProducts(slug), getFacts(slug)]);
  return { slug, list, facts };
}

export default async function Products({ searchParams }: { searchParams: Promise<{ business?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams, category = pickCategory(q.business);
  const groups = [];
  // One after another: the first visit copies each list into the database.
  for (const c of CATEGORIES) groups.push(await load(c.slug));
  return (
    <>
      <Title actions={<Link href={`/admin/products/new?business=${category ?? "clothing"}`} className="a-btn"><Icon name="plus" size={18} />Add product</Link>}>{category ? `${categoryName(category)} products` : "All products"}</Title>
      <Flash q={q} />
      <p className="a-muted">What you save here is what the website shows.</p>
      <CategoryTabs path="/admin/products" current={category} counts={Object.fromEntries(groups.map((g) => [g.slug, g.list.length]))} />
      {groups.filter((g) => !category || g.slug === category).map(({ slug, list, facts }) => (
        <section key={slug} className="a-card">
          <header className="d-head"><div><h2>{categoryName(slug)}</h2><p className="a-muted">{list.filter((p) => p.visible).length} on the website, {list.filter((p) => !p.visible).length} hidden</p></div>
            <Link href={`/admin/products/new?business=${slug}`} className="a-btn ghost">Add to {categoryName(slug).toLowerCase()}</Link></header>
          {list.length ? (
            <ul className="a-products">
              {list.map((p) => {
                const image = p.image ?? builtInImage(slug, p.key);
                return (
                  <li key={p.id} className={p.visible ? "" : "off"}>
                    <Link href={`/admin/products/${p.id}`} className="a-product-art" aria-label={`Edit ${p.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {image ? <img src={image} alt="" loading="lazy" /> : <span>No photo</span>}
                    </Link>
                    <b>{p.name}</b>
                    <span className="a-muted">{businesses[slug].categories.find((c) => c.id === p.group)?.label} · minimum {p.moq ?? facts.moq}{p.price ? ` · ${p.price}` : ""}</span>
                    {!p.visible && <span className="a-badge">Hidden</span>}
                    <div>
                      <Link href={`/admin/products/${p.id}`} className="a-btn">Edit</Link>
                      <form action={showProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="business" value={slug} /><input type="hidden" name="visible" value={p.visible ? "0" : "1"} /><Submit className="a-btn ghost">{p.visible ? "Hide" : "Show"}</Submit></form>
                      {p.visible && <a href={to(slug, `/products/${p.key}`)} target="_blank" rel="noreferrer" className="a-icon ring" aria-label={`See ${p.name} on the website`} title="See on the website"><Icon name="open" size={16} /></a>}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="a-muted">No products yet.</p>}
        </section>
      ))}
    </>
  );
}
