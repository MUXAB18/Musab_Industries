import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import LeatherPage from "@/components/sites/leather/Page";
import { ProcessView } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import * as Clothing from "@/components/sites/clothing/Inner";
import { getContent } from "@/lib/seo/store";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/process`);
}
export default async function Process({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  const process = (await getContent())[`/${slug}/process`]?.steps ?? b.process;
  if (slug === "leather")
    return (
      <LeatherPage>
        <ProcessView steps={process} facts={facts} />
        <SeoExtras path={`/${slug}/process`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.ProcessView steps={process} facts={facts} />
        <SeoExtras path={`/${slug}/process`} />
      </SurgicalPage>
    );
  return (
    <>
      <Clothing.ProcessView steps={process} facts={facts} />
      <SeoExtras path={`/${slug}/process`} />
    </>
  );
}
