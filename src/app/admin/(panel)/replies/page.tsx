import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, emailTemplates } from "@/db";
import { requireUser } from "@/lib/auth";
import { businessId } from "@/lib/leads";
import { TEMPLATE_KEYS, TEMPLATE_LABELS, defaultTemplates, type TemplateKey } from "@/lib/templates";
import { getFacts } from "@/lib/settings";
import { SLUGS, businesses, isSlug, originUrl } from "@/config/businesses";
import TemplateEditor from "@/components/admin/TemplateEditor";
import { Flash, Title } from "@/components/admin/ui";

export default async function Replies({ searchParams }: { searchParams: Promise<{ business?: string; key?: string; msg?: string; error?: string }> }) {
  await requireUser();
  const q = await searchParams;
  const slug = isSlug(q.business) ? q.business : "clothing";
  const key = (TEMPLATE_KEYS as readonly string[]).includes(q.key ?? "") ? (q.key as TemplateKey) : "auto_reply";
  const [saved] = await db.select().from(emailTemplates).where(and(eq(emailTemplates.businessId, await businessId(slug)), eq(emailTemplates.key, key)));
  const t = saved ?? defaultTemplates(slug)[key], f = await getFacts(slug);
  const sample = { contact_name: "Alex Example", company: "Example Brand", product: businesses[slug].categories[0].label, quantity: "500", country: "Germany", business_name: businesses[slug].name, moq: String(f.moq), sample_days: String(f.sampleDays), unsubscribe_url: `${originUrl(slug)}/unsubscribe?…` };
  return (
    <>
      <Title>Reply manager</Title>
      <Flash q={q} />
      <div className="a-tabs">{SLUGS.map((s) => <Link key={s} href={`/admin/replies?business=${s}&key=${key}`} aria-current={s === slug ? "page" : undefined}>{businesses[s].name}</Link>)}</div>
      <div className="a-tabs small">{TEMPLATE_KEYS.map((k) => <Link key={k} href={`/admin/replies?business=${slug}&key=${k}`} aria-current={k === key ? "page" : undefined}>{TEMPLATE_LABELS[k]}</Link>)}</div>
      <TemplateEditor key={`${slug}-${key}-${t.subject}-${t.body.length}`} business={slug} tkey={key} initial={{ subject: t.subject, body: t.body }} sample={sample} />
    </>
  );
}
