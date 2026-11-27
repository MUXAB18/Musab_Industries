import { to } from "@/config/businesses";
import Link from "next/link";
import { loadSite, meta, type SiteParams } from "@/lib/site-page";
import { PageHero, Steps } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  const { b } = await loadSite(params);
  return meta("Production process", `How an order moves at ${b.name}: from brief and sample to packed cartons.`, "/process");
}
export default async function Process({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  return (
    <>
      <PageHero eyebrow="Process" title="From your brief to shipped cartons" lede={`A sample about ${facts.sampleDays} days after the brief is agreed. Bulk production ${facts.leadWeeks} weeks after you approve it.`} />
      <section className="s-sec"><div className="wrap"><Steps b={b} /><div className="s-actions"><Link href={to(slug, "/quote")} className="btn btn-primary">Start with a quote request</Link></div></div></section>
    </>
  );
}
