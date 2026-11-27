import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, leads, businesses, followupJobs, socialAccounts } from "@/db";
import { requireUser } from "@/lib/auth";
import { stats } from "@/lib/stats";
import { emailMode } from "@/lib/email";
import { telegramConfigured } from "@/lib/telegram";
import { aiConfigured } from "@/lib/ai";
import { getFacts } from "@/lib/settings";
import { SLUGS, businesses as config } from "@/config/businesses";
import { Badge, Bars, Flash, Title, fmt } from "@/components/admin/ui";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireUser();
  const { denied } = await searchParams;
  const [s, recent, [failed], broken, facts] = await Promise.all([
    stats(),
    db.select({ lead: leads, business: businesses.name }).from(leads).innerJoin(businesses, eq(businesses.id, leads.businessId)).orderBy(desc(leads.createdAt)).limit(8),
    db.select({ n: sql<number>`count(*)::int` }).from(followupJobs).where(eq(followupJobs.status, "failed")),
    db.select().from(socialAccounts).where(sql`${socialAccounts.status} = 'reconnect' or ${socialAccounts.expiresAt} < now() + interval '7 days'`),
    Promise.all(SLUGS.map(async (x) => ({ slug: x, f: await getFacts(x) }))),
  ]);
  const placeholder = facts.filter((x) => x.f.email.endsWith(".example")).map((x) => config[x.slug].name);
  const warnings: [string, string, string?][] = [
    ...(emailMode() === "log" ? [["Email is not configured. Auto replies and follow-ups are recorded but NOT sent.", "bad"] as [string, string]] : []),
    ...(!telegramConfigured() ? [["Telegram is not configured, so hot lead alerts are not delivered.", "bad"] as [string, string]] : []),
    ...(placeholder.length ? [[`Placeholder contact email on: ${placeholder.join(", ")}.`, "bad", "/admin/settings"] as [string, string, string]] : []),
    ...(failed.n ? [[`${failed.n} email or alert job(s) failed after retries.`, "bad", "/admin/settings#logs"] as [string, string, string]] : []),
    ...broken.map((a) => [`Reconnect ${a.platform} account "${a.accountName}": its token has expired or expires soon.`, "bad", "/admin/social"] as [string, string, string]),
    ...(s.stale ? [[`${s.stale} lead(s) have gone stale with no reply for 30 days.`, "", "/admin/leads?status=stale"] as [string, string, string]] : []),
    ...(!aiConfigured() ? [["AI drafting is off until ANTHROPIC_API_KEY is set.", ""] as [string, string]] : []),
  ];
  const cards: [string, string | number, string][] = [
    ["New leads", s.fresh, "/admin/leads?status=new"], ["Open hot leads", s.hot, "/admin/leads?hot=1"], ["Follow-ups due today", s.due.length, "#due"],
    ["Leads this week", s.week, "/admin/leads"], ["Conversion rate", `${s.conversion}%`, "/admin/pipeline"],
  ];
  return (
    <>
      <Title>Dashboard</Title>
      {denied && <Flash q={{ error: "Only the owner can open that page." }} />}
      {warnings.map(([text, kind, href]) => <p key={text} className={`a-flash ${kind}`}>{text} {href && <Link href={href}>Open</Link>}</p>)}
      <ul className="a-stats">{cards.map(([label, value, href]) => <li key={label}><Link href={href}><b>{value}</b><span>{label}</span></Link></li>)}</ul>
      <div className="a-cols">
        <section className="a-card"><h2>Leads by source</h2><Bars rows={s.sources.map((x) => ({ label: x.source, n: x.n }))} /></section>
        <section className="a-card"><h2>New leads per week</h2><Bars rows={s.weekly.map((x) => ({ label: x.week, n: x.n }))} /></section>
      </div>
      <section className="a-card" id="due">
        <h2>Follow-ups due today</h2>
        {s.due.length ? <ul className="a-list">{s.due.map((d) => <li key={`${d.template_key}-${d.id}`}><Link href={`/admin/leads/${d.lead_id}`}>{d.company || `Lead ${d.lead_id}`}</Link><span>{d.template_key.replace("_", " day ")}</span><em>{fmt(d.run_at)}</em></li>)}</ul> : <p className="a-muted">Nothing due today.</p>}
      </section>
      <section className="a-card">
        <h2>Latest leads</h2>
        {recent.length ? <div className="a-scroll"><table><thead><tr><th>Received</th><th>Company</th><th>Business</th><th>Score</th><th>Status</th></tr></thead><tbody>
          {recent.map(({ lead, business }) => <tr key={lead.id}><td>{fmt(lead.createdAt)}</td><td><Link href={`/admin/leads/${lead.id}`}>{lead.company || lead.contactName}</Link></td><td>{business}</td><td className={lead.isHot ? "a-hot" : ""}>{lead.score}{lead.isHot ? " hot" : ""}</td><td><Badge status={lead.status} /></td></tr>)}
        </tbody></table></div> : <p className="a-muted">No leads yet.</p>}
      </section>
    </>
  );
}
