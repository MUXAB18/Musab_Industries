import { CATEGORIES } from "@/lib/categories";
import { businesses, SLUGS } from "@/config/businesses";
import { COUNTRIES } from "@/lib/countries";
import type { Lead } from "@/lib/leads";

const types = SLUGS.map((s) => ({ s, list: businesses[s].categories.map((c) => c.label) }));

/** The buyer and request fields, for a new lead and for correcting one. */
export default function LeadFields({ lead, business }: { lead?: Lead; business: string }) {
  const known = types.flatMap((t) => t.list).concat("Private label and OEM", "Other");
  return (
    <>
      <div className="a-row">
        <label>Category<select name="business" defaultValue={business}>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
        <label>Product type<select name="category" defaultValue={lead?.productInterest ?? ""}>
          <option value="">Not known yet</option>
          {lead?.productInterest && !known.includes(lead.productInterest) && <option>{lead.productInterest}</option>}
          {types.map((t) => <optgroup key={t.s} label={businesses[t.s].trade}>{t.list.map((x) => <option key={x}>{x}</option>)}</optgroup>)}
          <option>Private label and OEM</option><option>Other</option>
        </select></label>
      </div>
      <div className="a-row">
        <label>Buyer name<input name="name" defaultValue={lead?.contactName ?? ""} required maxLength={100} /></label>
        <label>Company<input name="company" defaultValue={lead?.company ?? ""} maxLength={140} /></label>
      </div>
      <div className="a-row">
        <label>Email<input name="email" type="email" defaultValue={lead?.email ?? ""} maxLength={160} /></label>
        <label>Phone or WhatsApp<input name="phone" type="tel" defaultValue={lead?.phone ?? ""} maxLength={40} /></label>
      </div>
      <div className="a-row">
        <label>Country<input name="country" list="countries" defaultValue={lead?.country ?? ""} maxLength={80} /></label>
        <label>Website<input name="companyWebsite" defaultValue={lead?.companyWebsite ?? ""} maxLength={200} /></label>
      </div>
      <datalist id="countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="a-row">
        <label>Quantity (pieces)<input name="quantity" type="number" min={1} step={1} defaultValue={lead?.quantity ?? ""} /></label>
        <label>Target price per piece (USD)<input name="targetPrice" type="number" min={0} step="0.01" defaultValue={lead?.targetPrice ?? ""} /></label>
      </div>
      <label>What they need<textarea name="details" rows={5} defaultValue={lead?.message ?? ""} maxLength={4000} /></label>
    </>
  );
}
