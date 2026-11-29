import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { businesses, isSlug, type Slug } from "@/config/businesses";
import { getFacts, type Facts } from "./settings";
import { getProducts, type SiteProduct } from "./catalog";

export type SiteParams = { params: Promise<{ site: string }> };

export async function loadSite(params: Promise<{ site: string }>) {
  const { site } = await params;
  if (!isSlug(site)) notFound();
  const slug = site as Slug;
  const [facts, products] = await Promise.all([getFacts(slug), getProducts(slug)]);
  return { slug, b: { ...businesses[slug], products }, facts };
}
export const meta = (title: string, description: string, path: string): Metadata =>
  ({ title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, type: "website" } });

export const productMoq = (f: Facts, p: SiteProduct) => p.moq || f.moq;
/** Never invents a price: shows what was entered in Settings, otherwise says it is quoted. */
export function priceText(f: Facts, p: SiteProduct) {
  const own = p.price?.trim();
  if (own) return own;
  if (f.priceMin != null && f.priceMax != null) return `USD ${f.priceMin} to ${f.priceMax} per piece`;
  return "Quoted for your specification";
}
export const jsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
