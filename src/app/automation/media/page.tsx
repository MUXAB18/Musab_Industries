import CategoryTabs from "@/components/admin/CategoryTabs";
import { sql } from "drizzle-orm";
import { db, businesses, contentItems } from "@/db";
import Uploader from "@/components/automation/Uploader";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";
import { deleteMedia } from "@/app/admin/actions/social";
import { listMedia, mediaPath } from "@/lib/social-media";
import { businessName, businessOptions, gate, pickBusiness, type Query } from "../data";

export default async function Media({ searchParams }: { searchParams: Promise<Query> }) {
  await gate("/automation/media");
  const q = await searchParams, business = pickBusiness(q.business), back = `/automation/media${business ? `?business=${business}` : ""}`;
  const ids = await db.select({ id: businesses.id, slug: businesses.slug }).from(businesses);
  const rows = await listMedia(business ? ids.find((b) => b.slug === business)?.id ?? -1 : undefined, 120);
  const used = (await db.execute<{ url: string; n: number }>(sql`select url, count(*)::int n from ${contentItems} c, jsonb_array_elements_text(c.media) url group by url`)).rows;
  return (
    <>
      <Title>Pictures</Title>
      <Flash q={q} />
      <section className="a-card"><h2>Add pictures</h2><Uploader businesses={businessOptions} initial={business ?? "clothing"} key={business ?? "all"} /></section>
      <CategoryTabs path="/automation/media" current={business} />
      <section className="a-card">
        {rows.length === 0 ? <p className="a-muted">No pictures yet. Upload photos of your own products.</p> : (
          <ul className="au-media">
            {rows.map((m) => {
              const url = mediaPath(m.key), n = used.find((u) => u.url === url)?.n ?? 0;
              return (
                <li key={m.id}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={m.alt || m.name} loading="lazy" />
                  </a>
                  <b title={m.name}>{m.name}</b>
                  <span className="a-muted">{businessName(ids.find((b) => b.id === m.businessId)?.slug ?? "")} · {m.width}×{m.height} · {Math.round(m.size / 1024)} KB · {fmt(m.createdAt, false)}</span>
                  {n ? <span className="a-muted">Used in {n} post(s)</span> : <form action={deleteMedia}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /><Submit className="a-btn danger" confirm="Delete this picture?">Delete</Submit></form>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
