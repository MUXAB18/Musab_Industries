import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { GROUP_NAME, to } from "@/config/businesses";
import { loadSite, meta, type SiteParams } from "@/lib/site-page";
import { PageHero } from "@/components/sites/Blocks";

export async function generateMetadata({ params }: SiteParams) {
  const { b } = await loadSite(params);
  return meta("About the factory", `${b.name} makes ${b.madeWhat} in Sialkot, Pakistan.`, "/about");
}
export default async function About({ params }: SiteParams) {
  const { slug, b } = await loadSite(params);
  const dir = path.join(process.cwd(), "public", "factory", slug);
  const photos = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(webp|jpe?g|png)$/i.test(f)).sort() : [];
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
          {slug === "surgical" && <p className="s-note">Requirements for instruments differ by market. Tell us where you will sell, and we will confirm in writing what we can and cannot supply before you order.</p>}
          {photos.length > 0 && <ul className="s-photos">{photos.map((f) => <li key={f}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/factory/${slug}/${f}`} alt={f.replace(/\.\w+$/, "").replace(/[-_]+/g, " ")} loading="lazy" /></li>)}</ul>}
          <div className="s-actions"><Link href={to(slug, "/quote")} className="btn btn-primary">Request a quote</Link></div>
        </div>
      </section>
    </>
  );
}
