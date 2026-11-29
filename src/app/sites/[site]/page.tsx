import type { Metadata } from "next";
import { loadSite, type SiteParams } from "@/lib/site-page";
import LeatherHero from "@/components/sites/LeatherHero";
import LeatherPage from "@/components/sites/leather/Page";
import LeatherHome from "@/components/sites/leather/Home";
import SurgicalHero from "@/components/sites/SurgicalHero";
import SurgicalPage from "@/components/sites/surgical/Page";
import SurgicalHome from "@/components/sites/surgical/Home";
import { SLUGS } from "@/config/businesses";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import { getContent } from "@/lib/seo/store";

// Built ahead of time (and refreshed like the rest of the site), so the front page doors open without waiting.
export const generateStaticParams = () => SLUGS.filter((s) => s !== "clothing").map((site) => ({ site }));

export async function generateMetadata({ params }: SiteParams): Promise<Metadata> {
  return seoMeta(`/${(await loadSite(params)).slug}`);
}

export default async function SiteHome({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  const content = (await getContent())[`/${slug}`] ?? {};
  if (slug === "leather")
    return (
      <>
        <LeatherHero facts={facts} />
        <LeatherPage>
          <LeatherHome b={b} facts={facts} content={content} />
          <SeoExtras path={`/${slug}`} />
        </LeatherPage>
      </>
    );
  return (
    <>
      <SurgicalHero facts={facts} />
      <SurgicalPage>
        <SurgicalHome b={b} facts={facts} content={content} />
        <SeoExtras path={`/${slug}`} />
      </SurgicalPage>
    </>
  );
}
