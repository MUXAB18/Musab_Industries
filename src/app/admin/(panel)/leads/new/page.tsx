import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { pickCategory } from "@/lib/categories";
import { LEAD_SOURCES } from "@/lib/lead-sources";
import { addLead } from "../../../actions/leads";
import ActionForm from "@/components/admin/ActionForm";
import LeadFields from "@/components/admin/LeadFields";
import { Title } from "@/components/admin/ui";

export default async function NewLead({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  await requireUser();
  const business = pickCategory((await searchParams).business) ?? "clothing";
  return (
    <>
      <Link href="/admin/leads" className="a-muted">← All leads</Link>
      <Title>Add lead</Title>
      <section className="a-card a-narrow">
        <p className="a-muted">For a buyer who called, wrote on WhatsApp or met you in person. An email or a phone number is needed.</p>
        <ActionForm action={addLead} submit="Add lead">
          <LeadFields business={business} />
          <label>Where did they come from?<select name="source">{LEAD_SOURCES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></label>
          <label className="a-check"><input type="checkbox" name="autoEmail" /> Send this buyer the automatic reply and follow-up emails</label>
        </ActionForm>
      </section>
    </>
  );
}
