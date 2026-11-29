import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, emailTemplates } from "@/db";
import { businessId } from "@/lib/leads";
import { TEMPLATE_KEYS, TEMPLATE_LABELS, defaultTemplates, type TemplateKey } from "@/lib/templates";
import { getFacts } from "@/lib/settings";
import { businesses, isSlug, originUrl } from "@/config/businesses";
import { CATEGORIES } from "@/lib/categories";
import TemplateEditor from "@/components/admin/TemplateEditor";
import { Flash, Title } from "@/components/admin/ui";
import { gate } from "../data";

export default async function Replies({ searchParams }: { searchParams: Promise<{ business?: string; key?: string; msg?: string; error?: string }> }) {
  await gate("/automation/replies");
  const q = await searchParams;
  const slug = isSlug(q.business) ? q.business : "clothing";
  const key = (TEMPLATE_KEYS as readonly string[]).includes(q.key ?? "") ? (q.key as TemplateKey) : "auto_reply";
  const [saved] = await db.select().from(emailTemplates).where(and(eq(emailTemplates.businessId, await businessId(slug)), eq(emailTemplates.key, key)));
  const t = saved ?? defaultTemplates(slug)[key], f = await getFacts(slug);
  const sample = { contact_name: "Alex Example", company: "Example Brand", product: businesses[slug].categories[0].label, quantity: "500", country: "Germany", business_name: businesses[slug].name, moq: String(f.moq), sample_days: String(f.sampleDays), unsubscribe_url: `${originUrl(slug)}/unsubscribe?…` };
  return (
    <>
      <Title>Email replies</Title>
      <Flash q={q} />
      <p className="a-muted">The emails buyers receive. Each category has its own wording.</p>
      <nav className="a-cats" aria-label="Category">{CATEGORIES.map((c) => <Link key={c.slug} href={`/automation/replies?business=${c.slug}&key=${key}`} aria-current={c.slug === slug ? "page" : undefined}>{c.name}</Link>)}</nav>
      <div className="a-tabs small">{TEMPLATE_KEYS.map((k) => <Link key={k} href={`/automation/replies?business=${slug}&key=${k}`} aria-current={k === key ? "page" : undefined}>{TEMPLATE_LABELS[k]}</Link>)}</div>
      <TemplateEditor key={`${slug}-${key}-${t.subject}-${t.body.length}`} business={slug} tkey={key} initial={{ subject: t.subject, body: t.body }} sample={sample} />
    </>
  );
}
