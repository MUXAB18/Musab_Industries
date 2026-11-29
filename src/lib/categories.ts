// The company has one website with three categories. Safe to import anywhere.
import { SLUGS, businesses, isSlug, type Slug } from "@/config/businesses";

export const CATEGORIES = SLUGS.map((slug) => ({ slug, name: businesses[slug].trade }));
export const categoryName = (slug: string | null | undefined) => (isSlug(slug) ? businesses[slug].trade : "No category");
export const pickCategory = (v: string | null | undefined): Slug | null => (isSlug(v) ? v : null);
