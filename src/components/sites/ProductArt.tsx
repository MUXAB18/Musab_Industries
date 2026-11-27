import { existsSync } from "node:fs";
import path from "node:path";
import type { CatalogProduct, Slug } from "@/config/businesses";
import { GLYPHS } from "./glyphs";

const photo = (slug: Slug, p: CatalogProduct) => {
  if (p.image) return p.image;
  for (const ext of ["webp", "jpg", "png"]) {
    const rel = `/products/${slug}/${p.id}.${ext}`;
    if (existsSync(path.join(process.cwd(), "public", rel))) return rel;
  }
  return null;
};

/** The product photo if one has been added, otherwise a labelled line drawing. No stock imagery. */
export default function ProductArt({ slug, product }: { slug: Slug; product: CatalogProduct }) {
  const src = photo(slug, product);
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <div className="s-art"><img src={src} alt={`${product.name} made by Musab Industries`} loading="lazy" /></div>;
  return (
    <div className="s-art s-art-draw">
      <svg viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={`Line drawing of ${product.name.toLowerCase()}`}>{GLYPHS[product.category]}</svg>
      <small>Photo coming soon</small>
    </div>
  );
}
