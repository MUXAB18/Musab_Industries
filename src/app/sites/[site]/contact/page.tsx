import Link from "next/link";
import { GROUP_NAME, to } from "@/config/businesses";
import { loadSite, meta, type SiteParams } from "@/lib/site-page";
import { PageHero } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  const { b } = await loadSite(params);
  return meta("Contact", `Contact ${b.name} in Sialkot, Pakistan about ${b.madeWhat}.`, "/contact");
}
export default async function Contact({ params }: SiteParams) {
  const { slug, facts } = await loadSite(params);
  const wa = facts.whatsapp.replace(/\D/g, "");
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to us" lede="For pricing, the quote form gets you the fastest useful answer." />
      <section className="s-sec">
        <div className="wrap">
          <ul className="s-cats">
            <li><a href={`mailto:${facts.email}`}><b>Email</b><span>{facts.email}</span><i>Write to us →</i></a></li>
            {wa && <li><a href={`https://wa.me/${wa}`} rel="noopener"><b>WhatsApp</b><span>{facts.whatsapp}</span><i>Start a chat →</i></a></li>}
            <li><Link href={to(slug, "/quote")}><b>Quote request</b><span>Product, quantity and target price in four steps.</span><i>Open the form →</i></Link></li>
            <li><div><b>{GROUP_NAME}</b><span>Sialkot, Pakistan. {facts.hours} (Pakistan time).</span></div></li>
          </ul>
        </div>
      </section>
    </>
  );
}
