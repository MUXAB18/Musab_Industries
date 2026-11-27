import { loadSite, meta, type SiteParams } from "@/lib/site-page";
import { QuoteBlock } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  const { b, facts } = await loadSite(params);
  return meta("Request a quote", `Request a quote from ${b.name}. Minimum order ${facts.moq} pieces.`, "/quote");
}
export default async function Quote({ params }: SiteParams) {
  const { slug, facts } = await loadSite(params);
  return (
    <div className="s-quotepage dark">
      <h1 className="sr-only">Request a quote</h1>
      <QuoteBlock slug={slug} facts={facts} />
    </div>
  );
}
