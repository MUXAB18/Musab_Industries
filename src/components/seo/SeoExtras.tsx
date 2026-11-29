// What the SEO panel adds inside a page: structured data, extra meta tags and a text block above the footer.
import { buildSchema } from "@/lib/seo/types";
import { getPageSeo, getGlobal } from "@/lib/seo/store";
import { findPage } from "@/lib/seo/pages";
import { jsonLd } from "@/lib/site-page";
import { GROUP_NAME, businesses, siteUrl } from "@/config/businesses";
import { getFacts } from "@/lib/settings";

/** A piece of structured data the page already has. Hidden when switched off in the panel. */
export async function BuiltIn({ path, id, data }: { path: string; id: string; data: object }) {
  if ((await getPageSeo(path)).hiddenSchema.includes(id)) return null;
  // Name, logo, phone and profiles entered under Global settings describe the company everywhere.
  let out = data;
  if (id === "organization") {
    const g = await getGlobal(), b = g.business;
    const sameAs = [...Object.values(g.social), ...b.profiles.split("\n")].filter(Boolean);
    const address = Object.fromEntries(Object.entries({ streetAddress: b.street, addressLocality: b.city, addressRegion: b.region, postalCode: b.postalCode, addressCountry: b.country }).filter(([, v]) => v));
    out = {
      ...data, ...(b.name && path === "/" ? { name: b.name } : {}), ...(b.logo ? { logo: b.logo } : {}), ...(b.phone ? { telephone: b.phone } : {}), ...(b.email ? { email: b.email } : {}),
      ...(b.description && path === "/" ? { description: b.description } : {}), ...(b.priceRange ? { priceRange: b.priceRange } : {}), ...(sameAs.length ? { sameAs } : {}),
      ...(Object.keys(address).length ? { address: { "@type": "PostalAddress", ...address } } : {}),
    };
  }
  return <script type="application/ld+json" data-seo={id} dangerouslySetInnerHTML={jsonLd(out)} />;
}

export default async function SeoExtras({ path }: { path: string }) {
  const page = await findPage(path);
  if (!page) return null;
  const seo = await getPageSeo(path);
  const post = page.kind === "post" ? await postSchema(path) : [];
  // The two front pages write their own organization block; every other page that has one gets it here.
  const org = page.slug && page.path !== "/clothing" && page.builtIn.includes("organization") ? page.slug : null;
  const blocks = [...seo.schema, ...post].map(buildSchema).filter((x): x is object => !!x);
  return (
    <>
      {org && <BuiltIn path={path} id="organization" data={{ "@context": "https://schema.org", "@type": "Organization", name: businesses[org].name, legalName: GROUP_NAME, url: siteUrl(org), email: (await getFacts(org)).email, address: { "@type": "PostalAddress", addressLocality: "Sialkot", addressCountry: "PK" }, description: businesses[org].description }} />}
      {blocks.map((b, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(b)} />)}
      {/* React moves these into the head. */}
      {seo.meta.map((m) => <meta key={`${m.attr}:${m.key}`} {...{ [m.attr]: m.key }} content={m.content} />)}
      {seo.extra && <div className="seo-extra"><div className="wrap prose" dangerouslySetInnerHTML={{ __html: seo.extra }} /></div>}
    </>
  );
}

async function postSchema(path: string) {
  const { sitePosts } = await import("@/lib/seo/blog");
  const [, slug, , id] = path.split("/");
  return (await sitePosts(slug as "clothing")).find((p) => p.slug === id)?.data?.schema ?? [];
}
