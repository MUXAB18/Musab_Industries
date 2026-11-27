import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, leads, businesses, interactions, followupJobs, orders, emailTemplates } from "@/db";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_LABELS, templateVars } from "@/lib/leads";
import { TEMPLATE_KEYS, TEMPLATE_LABELS, defaultTemplates, render } from "@/lib/templates";
import { unsubscribeUrl } from "@/lib/unsubscribe";
import { getFacts } from "@/lib/settings";
import { aiConfigured } from "@/lib/ai";
import type { Slug } from "@/config/businesses";
import { addActivity, changeStatus, deleteLead, saveOrder, stopFollowups } from "../../../actions/leads";
import ReplyBox from "@/components/admin/ReplyBox";
import Submit from "@/components/admin/Submit";
import { Badge, Flash, Title, fmt } from "@/components/admin/ui";

export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [row] = await db.select({ lead: leads, slug: businesses.slug, business: businesses.name }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).where(eq(leads.id, id));
  if (!row) notFound();
  const { lead, business } = row, slug = row.slug as Slug;
  const [timeline, jobs, [order], saved, facts] = await Promise.all([
    db.select().from(interactions).where(eq(interactions.leadId, id)).orderBy(desc(interactions.createdAt), desc(interactions.id)),
    db.select().from(followupJobs).where(eq(followupJobs.leadId, id)).orderBy(followupJobs.runAt),
    db.select().from(orders).where(eq(orders.leadId, id)),
    db.select().from(emailTemplates).where(eq(emailTemplates.businessId, lead.businessId)),
    getFacts(slug),
  ]);
  const vars = templateVars(lead, slug, facts, unsubscribeUrl(id, slug));
  const templates = TEMPLATE_KEYS.map((k) => { const t = saved.find((x) => x.key === k) ?? defaultTemplates(slug)[k]; return { label: TEMPLATE_LABELS[k], subject: render(t.subject, vars), body: render(t.body, vars) }; });
  const info: [string, React.ReactNode][] = [
    ["Contact", lead.contactName], ["Email", lead.email ? <>{<a href={`mailto:${lead.email}`}>{lead.email}</a>}{lead.freeEmail ? " (free mail)" : ""}</> : "none"],
    ["Phone", lead.phone], ["Country", lead.country], ["Website", lead.companyWebsite], ["Product", lead.productInterest],
    ["Quantity", lead.quantity?.toLocaleString("en-GB")], ["Target price", lead.targetPrice ? `USD ${Number(lead.targetPrice)}` : null],
    ["Source", `${lead.source}${lead.utm && Object.keys(lead.utm).length ? ` (${Object.entries(lead.utm).map(([k, v]) => `${k.slice(4)}=${v}`).join(", ")})` : ""}`],
    ["Received", fmt(lead.createdAt)], ["Unsubscribed", lead.unsubscribedAt ? fmt(lead.unsubscribedAt) : null],
  ];
  return (
    <>
      <Link href="/admin/leads" className="a-muted">← All leads</Link>
      <Title actions={<span><Badge status={lead.status} /> {lead.isHot && <span className="a-badge hot">Hot</span>}</span>}>{lead.company || lead.contactName}</Title>
      <p className="a-muted">{business}</p>
      <Flash q={await searchParams} />
      <div className="a-cols">
        <section className="a-card">
          <h2>Request</h2>
          <dl className="a-dl">{info.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <pre className="a-pre">{lead.message}</pre>
          {lead.files && <p>{lead.files.names.map((f) => <a key={f} className="a-file" href={`/admin/file/${lead.files!.dir}/${f}`}>{f}</a>)}</p>}
          <h3>Score {lead.score}</h3>
          <ul className="a-plain">{lead.scoreReasons?.length ? lead.scoreReasons.map((r) => <li key={r}>{r}</li>) : <li>No scoring rules matched.</li>}</ul>
        </section>
        <div>
          <section className="a-card">
            <h2>Status</h2>
            <form action={changeStatus} className="a-form">
              <input type="hidden" name="id" value={id} />
              <label>Pipeline stage<select name="status" defaultValue={lead.status} key={lead.status}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></label>
              {!order && <div className="a-row"><label>Order amount (when won)<input name="amount" type="number" step="0.01" min={0} /></label><label>Currency<input name="currency" defaultValue="USD" maxLength={3} /></label></div>}
              <Submit>Save status</Submit>
              <p className="a-muted">Any status other than New cancels pending follow-ups.</p>
            </form>
          </section>
          {order && (
            <section className="a-card">
              <h2>Order #{order.id}</h2>
              <form action={saveOrder} className="a-form">
                <input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="back" value={`/admin/leads/${id}`} />
                <div className="a-row"><label>Amount<input name="amount" type="number" step="0.01" min={0} defaultValue={order.totalAmount ?? ""} /></label><label>Currency<input name="currency" defaultValue={order.currency} maxLength={3} /></label></div>
                <label>Order status<select name="status" defaultValue={order.status}>{["quoted", "confirmed", "in_production", "shipped", "delivered"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></label>
                <Submit>Save order</Submit>
              </form>
            </section>
          )}
          <section className="a-card">
            <h2>Emails and alerts queue</h2>
            {jobs.length ? <ul className="a-list">{jobs.map((j) => <li key={j.id}><span>{j.templateKey.replace(/_/g, " ")}</span><Badge status={j.status} /><em title={j.lastError ?? ""}>{fmt(j.sentAt ?? j.runAt)}{j.status === "failed" || (j.status === "pending" && j.lastError) ? `: ${j.lastError}` : ""}</em></li>)}</ul> : <p className="a-muted">Nothing queued.</p>}
            {jobs.some((j) => j.status === "pending" && j.templateKey.startsWith("followup")) && <form action={stopFollowups}><input type="hidden" name="id" value={id} /><Submit className="a-btn ghost">Cancel follow-ups</Submit></form>}
          </section>
        </div>
      </div>
      {lead.email && <section className="a-card"><h2>Reply</h2><ReplyBox leadId={id} to={lead.email} templates={templates} ai={aiConfigured()} /></section>}
      <section className="a-card">
        <h2>Add to timeline</h2>
        <form action={addActivity} className="a-form">
          <input type="hidden" name="id" value={id} />
          <div className="a-row">
            <label>Type<select name="kind">
              <option value="note">Note</option><option value="call">Call I made</option><option value="whatsapp">WhatsApp I sent</option><option value="email">Email I sent elsewhere</option>
              <option value="reply_email">Buyer replied by email</option><option value="reply_whatsapp">Buyer replied on WhatsApp</option><option value="reply_call">Buyer called</option>
            </select></label>
            <label>Remind me on (optional, Pakistan time)<input type="datetime-local" name="next" /></label>
          </div>
          <label>Details<textarea name="body" rows={3} required /></label>
          <Submit>Add</Submit>
        </form>
      </section>
      <section className="a-card">
        <h2>Timeline</h2>
        <ol className="a-timeline">{timeline.map((t) => <li key={t.id} className={t.direction}><p><b>{t.subject}</b><span>{t.channel} · {t.direction === "in" ? "from buyer" : t.direction === "out" ? "from us" : "internal"} · {fmt(t.createdAt)}{t.nextFollowUp ? ` · reminder ${fmt(t.nextFollowUp)}` : ""}</span></p>{t.body && <pre className="a-pre">{t.body}</pre>}</li>)}</ol>
      </section>
      {user.role === "owner" && (
        <details className="a-card"><summary>Delete this lead</summary>
          <form action={deleteLead} className="a-form"><input type="hidden" name="id" value={id} /><label>Type DELETE to remove the lead and its history for good (for example after a data deletion request)<input name="confirm" autoComplete="off" /></label><Submit className="a-btn danger">Delete lead</Submit></form>
        </details>
      )}
    </>
  );
}
