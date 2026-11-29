import type { SiteProduct } from "@/lib/catalog";
import { photo } from "../ProductArt";
import Draw from "../kit/Draw";
import { DRAWINGS } from "./drawings";

export const drawingOf = (p: SiteProduct) => DRAWINGS[p.id] ?? DRAWINGS[p.category] ?? DRAWINGS.scissors;

/** The product picture if one has been added, otherwise a labelled line drawing. No stock imagery. */
export default function Art({ product }: { product: SiteProduct }) {
  const src = photo("surgical", product);
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <span className="ss-art has-photo"><img src={src} alt={product.name} loading="lazy" /></span>;
  return (
    <span className="ss-art">
      <Draw p="ss" art={drawingOf(product)} label={`Line drawing of ${product.name.toLowerCase()}`} />
      <small>Photo coming soon</small>
    </span>
  );
}
