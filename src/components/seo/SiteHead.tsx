import { getGlobal, getTags } from "@/lib/seo/store";
import { VERIFICATIONS } from "@/lib/seo/site-types";

/** Ownership checks and site-wide meta tags. React moves them into the head. */
export default async function SiteHead() {
  const [g, tags] = await Promise.all([getGlobal(), getTags()]);
  return (
    <>
      {VERIFICATIONS.filter((v) => tags[v.key]).map((v) => <meta key={v.key} {...(v.meta.startsWith("fb:") ? { property: v.meta } : { name: v.meta })} content={tags[v.key]} />)}
      {g.richPins && <meta name="pinterest-rich-pin" content="true" />}
      {g.meta.map((m) => <meta key={`${m.attr}:${m.key}`} {...{ [m.attr]: m.key }} content={m.content} />)}
    </>
  );
}
