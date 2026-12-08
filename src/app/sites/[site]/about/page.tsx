import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { GROUP_NAME, to } from "@/config/businesses";
import { loadSite, type SiteParams } from "@/lib/site-page";
import { seoMeta } from "@/lib/seo/meta";
import SeoExtras from "@/components/seo/SeoExtras";
import { getContent } from "@/lib/seo/store";
import LeatherPage from "@/components/sites/leather/Page";
import { AboutView } from "@/components/sites/leather/Inner";
import SurgicalPage from "@/components/sites/surgical/Page";
import * as Surgical from "@/components/sites/surgical/Inner";
import { PageHero } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  return seoMeta(`/${(await loadSite(params)).slug}/about`);
}
export default async function About({ params }: SiteParams) {
  const { slug, b, facts } = await loadSite(params);
  const dir = path.join(process.cwd(), "public", "factory", slug);
  const photos = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(webp|jpe?g|png)$/i.test(f)).sort() : [];
  const alt = (f: string) => f.replace(/\.\w+$/, "").replace(/[-_]+/g, " ");
  if (slug === "leather")
    return (
      <LeatherPage>
        <AboutView b={b} facts={facts} blurbs={(await getContent())[`/${slug}`]?.blurbs} photos={photos.map((f) => ({ src: `/factory/${slug}/${f}`, alt: alt(f) }))} />
        <SeoExtras path={`/${slug}/about`} />
      </LeatherPage>
    );
  if (slug === "surgical")
    return (
      <SurgicalPage>
        <Surgical.AboutView b={b} facts={facts} blurbs={(await getContent())[`/${slug}`]?.blurbs} photos={photos.map((f) => ({ src: `/factory/${slug}/${f}`, alt: alt(f) }))} />
        <SeoExtras path={`/${slug}/about`} />
      </SurgicalPage>
    );
  return (
    <>
      <PageHero eyebrow="About" title="Made in Sialkot, checked against one standard" lede={`${b.name}, part of ${GROUP_NAME}, makes ${b.madeWhat}.`} />
      <section className="s-sec">
        <div className="wrap">
          <ul className="s-cats">
            <li><div><b>Samples before bulk</b><span>Nothing goes into a bulk run until you have approved a sample.</span></div></li>
            <li><div><b>One approved standard</b><span>The approved sample is the reference every piece is measured against.</span></div></li>
            <li><div><b>A person on every request</b><span>Each quote request is read by a person and answered by email.</span></div></li>
          </ul>
          {photos.length > 0 && <ul className="s-photos">{photos.map((f) => <li key={f}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/factory/${slug}/${f}`} alt={f.replace(/\.\w+$/, "").replace(/[-_]+/g, " ")} loading="lazy" /></li>)}</ul>}
          <div className="s-actions"><Link href={to(slug, "/quote")} className="btn btn-primary">Request a quote</Link></div>
        </div>
      </section>
      <SeoExtras path={`/${slug}/about`} />
    </>
  );
}
