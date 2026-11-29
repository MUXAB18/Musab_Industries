import { notFound } from "next/navigation";
import { loadSite } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import { CategoryView } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import * as Clothing from "@/components/sites/clothing/Inner";

type Props = { params: Promise<{ site: string; cat: string }> };
async function load(params: Props["params"]) {
  const s = await loadSite(params), { cat } = await params;
  const c = s.b.categories.find((x) => x.id === cat);
  if (!c) notFound();
  return { ...s, c };
}
export async function generateMetadata({ params }: Props) {
  const { slug, c } = await load(params);
  return seoMeta(`/${slug}/products/category/${c.id}`);
}
export default async function CategoryPage({ params }: Props) {
  const { slug, b, c, facts } = await load(params);
  if (slug === "leather")
    return (
      <LeatherPage>
        <CategoryView b={b} c={c} facts={facts} />
        <SeoExtras path={`/${slug}/products/category/${c.id}`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.CategoryView b={b} c={c} facts={facts} />
        <SeoExtras path={`/${slug}/products/category/${c.id}`} />
      </SurgicalPage>
    );
  return (
    <>
      <Clothing.CategoryView b={b} c={c} facts={facts} />
      <SeoExtras path={`/${slug}/products/category/${c.id}`} />
    </>
  );
}
