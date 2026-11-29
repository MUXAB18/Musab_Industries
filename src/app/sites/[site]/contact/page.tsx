import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import { ContactView } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import * as Clothing from "@/components/sites/clothing/Inner";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/contact`);
}
export default async function Contact({ params }: SiteParams) {
  const { slug, facts } = await loadSite(params);
  if (slug === "leather")
    return (
      <LeatherPage>
        <ContactView facts={facts} />
        <SeoExtras path={`/${slug}/contact`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.ContactView facts={facts} />
        <SeoExtras path={`/${slug}/contact`} />
      </SurgicalPage>
    );
  return (
    <>
      <Clothing.ContactView facts={facts} />
      <SeoExtras path={`/${slug}/contact`} />
    </>
  );
}
