import type { Product } from "@/content/products";

export type View = "front" | "side" | "back";

/** Renders a garment photo. Real-finish garments show as is; white garments are tinted through a mask. */
export default function GarmentImage({ p, view, color, trim }: { p: Product; view: View; color?: string; trim?: string }) {
  const src = `/${p.id}-${view}.webp`;
  if (!p.tint) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="gi-img gi-raw" src={src} alt="" draggable={false} loading="lazy" />;
  }
  const mask = p.tint === "mask" ? `/${p.id}-${view}-tint.webp` : src;
  const mask2 = `/${p.id}-${view}-tint2.webp`;
  const m = (u: string) => ({ WebkitMaskImage: `url(${u})`, maskImage: `url(${u})` });
  return (
    <>
      <span className="gi-tint" style={{ background: color ?? p.colors![0], ...m(mask) }} />
      {p.tint2 && <span className="gi-tint" style={{ background: trim ?? p.trimColors![0], ...m(mask2) }} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="gi-img gi-mul" src={src} alt="" draggable={false} loading="lazy" />
    </>
  );
}
