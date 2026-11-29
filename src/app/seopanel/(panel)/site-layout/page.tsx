import Link from "next/link";
import { requireSeo } from "@/lib/seo/auth";
import { getLayouts } from "@/lib/seo/store";
import { defaultFooter, defaultHeader } from "@/lib/seo/layout";
import { CATEGORIES, pickCategory } from "@/lib/categories";
import { to } from "@/config/businesses";
import LayoutEditor from "@/components/seopanel/LayoutEditor";
import { Title } from "@/components/admin/ui";

export default async function SiteLayout({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireSeo();
  const slug = pickCategory((await searchParams).category) ?? "clothing", own = (await getLayouts())[slug];
  return (
    <>
      <Title actions={<a href={to(slug)} target="_blank" rel="noreferrer" className="a-btn ghost">View this category</a>}>Site Layout</Title>
      <nav className="a-cats" aria-label="Category">{CATEGORIES.map((c) => <Link key={c.slug} href={`/seopanel/site-layout?category=${c.slug}`} aria-current={c.slug === slug ? "page" : undefined}>{c.name}</Link>)}</nav>
      <p className="a-muted">Each category has its own header and footer. The front page has its own design and is not changed here.</p>
      <LayoutEditor key={`${slug}-${!!own?.header}-${!!own?.footer}`} slug={slug} header={own?.header ?? defaultHeader(slug)} footer={own?.footer ?? defaultFooter(slug)} custom={{ header: !!own?.header, footer: !!own?.footer }} />
    </>
  );
}
