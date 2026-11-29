import type { SiteProduct } from "@/lib/catalog";
import { photo } from "../ProductArt";
import Draw from "../kit/Draw";
import { DRAWINGS } from "./drawings";

/** The product photo if one has been added, otherwise a labelled line drawing. No stock imagery. */
export default function LeatherArt({ product }: { product: SiteProduct }) {
  const src = photo("leather", product);
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <span className="ls-art has-photo"><img src={src} alt={product.name} loading="lazy" /></span>;
  const art = DRAWINGS[product.id] ?? DRAWINGS[product.category] ?? DRAWINGS.wallets;
  return (
    <span className="ls-art">
      <Draw p="ls" art={art} label={`Line drawing of ${product.name.toLowerCase()}`} />
      <small>Photo coming soon</small>
    </span>
  );
}
