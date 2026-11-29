import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import LeatherQuote from "@/components/sites/leather/Quote";
import SurgicalPage from "@/components/sites/surgical/Page";
import SurgicalQuote from "@/components/sites/surgical/Quote";
import * as Clothing from "@/components/sites/clothing/Inner";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/quote`);
}
export default async function Quote({ params }: SiteParams) {
  const { slug, facts } = await loadSite(params);
  if (slug === "leather")
    return (
      <LeatherPage>
        <div className="s-quotepage dark">
          <h1 className="sr-only">Request a quote</h1>
          <LeatherQuote facts={facts} />
          <SeoExtras path={`/${slug}/quote`} />
        </div>
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <div className="s-quotepage dark">
          <h1 className="sr-only">Request a quote</h1>
          <SurgicalQuote facts={facts} />
          <SeoExtras path={`/${slug}/quote`} />
        </div>
      </SurgicalPage>
    );
  return (
    <div className="cs s-quotepage dark">
      <h1 className="sr-only">Request a quote</h1>
      <Clothing.Quote facts={facts} />
      <SeoExtras path={`/${slug}/quote`} />
    </div>
  );
}
