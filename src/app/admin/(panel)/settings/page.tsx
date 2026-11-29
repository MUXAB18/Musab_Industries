import { db, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { getFacts, getScoring } from "@/lib/settings";
import { SLUGS } from "@/config/businesses";
import { categoryName } from "@/lib/categories";
import Link from "next/link";
import { addUser, changePassword, removeUser, saveCategory, saveContact, saveScoring } from "../../actions/settings";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

const SCORE = [["moqPoints", "Quantity meets the minimum"], ["businessEmailPoints", "Business email"], ["websitePoints", "Company website given"], ["targetPricePoints", "Target price within range"], ["priorityCountryPoints", "Priority country"], ["messagePoints", "Detailed message"], ["messageMinLength", "Characters that count as detailed"], ["hotThreshold", "Hot lead threshold"]] as const;

export default async function Settings({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const me = await requireUser("owner");
  const [scoring, people, facts] = await Promise.all([
    getScoring(), db.select().from(users).orderBy(users.id),
    Promise.all(SLUGS.map(async (s) => ({ s, f: await getFacts(s) }))),
  ]);
  const contact = facts[0].f;
  return (
    <>
      <Title>Settings</Title>
      <Flash q={await searchParams} />
      <section className="a-card">
        <h2>Website contact details</h2>
        <p className="a-muted">One website, one contact. Shown in all three categories.</p>
        <form action={saveContact} className="a-form" key={JSON.stringify(contact)}>
          <div className="a-row"><label>Contact email<input name="email" type="email" defaultValue={contact.email} required /></label><label>WhatsApp number with country code<input name="whatsapp" defaultValue={contact.whatsapp} /></label><label>Opening hours<input name="hours" defaultValue={contact.hours} /></label></div>
          <Submit>Save contact details</Submit>
        </form>
      </section>
      <section className="a-card">
        <h2>Minimum order and prices for each category</h2>
        <p className="a-muted">A single product can have its own minimum and price: set them under <Link href="/admin/products">Products</Link>.</p>
        {facts.map(({ s, f }) => (
          <details key={s} className="a-post"><summary>{categoryName(s)}: minimum {f.moq}, sample in {f.sampleDays} days</summary>
            <form action={saveCategory} className="a-form" key={JSON.stringify(f)}>
              <input type="hidden" name="business" value={s} />
              <div className="a-row"><label>Minimum order (pieces)<input name="moq" type="number" min={1} defaultValue={f.moq} required /></label><label>Sample time (days)<input name="sampleDays" type="number" min={1} defaultValue={f.sampleDays} required /></label><label>Bulk lead time (weeks)<input name="leadWeeks" defaultValue={f.leadWeeks} required /></label></div>
              <div className="a-row"><label>Price range, lowest (USD)<input name="priceMin" type="number" step="0.01" min={0} defaultValue={f.priceMin ?? ""} /></label><label>Price range, highest (USD)<input name="priceMax" type="number" step="0.01" min={0} defaultValue={f.priceMax ?? ""} /></label></div>
              <Submit>Save {categoryName(s)}</Submit>
            </form>
          </details>
        ))}
      </section>
      <section className="a-card">
        <h2>Lead scoring</h2>
        <form action={saveScoring} className="a-form" key={JSON.stringify(scoring)}>
          {SCORE.map(([k, label]) => <label key={k} className="a-inline">{label}<input name={k} type="number" min={0} defaultValue={scoring[k]} required /></label>)}
          <label>Priority countries (comma separated)<textarea name="priorityCountries" rows={3} defaultValue={scoring.priorityCountries.join(", ")} /></label>
          <Submit>Save scoring</Submit>
        </form>
      </section>
      <section className="a-card">
        <h2>Team</h2>
        <ul className="a-list">{people.map((u) => <li key={u.id}><span>{u.email}</span><em>{u.role}</em>{u.id !== me.id && <form action={removeUser}><input type="hidden" name="id" value={u.id} /><Submit className="a-btn ghost" confirm={`Remove ${u.email}?`}>Remove</Submit></form>}</li>)}</ul>
        <form action={addUser} className="a-row"><label>Email<input name="email" type="email" required autoComplete="off" /></label><label>Password (10+ characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label><label>Role<select name="role"><option value="staff">staff (no settings)</option><option value="owner">owner</option></select></label><Submit>Add user</Submit></form>
        <details><summary>Change my password</summary><form action={changePassword} className="a-row"><label>Current<input name="current" type="password" required autoComplete="current-password" /></label><label>New<input name="next" type="password" minLength={10} required autoComplete="new-password" /></label><Submit>Change</Submit></form></details>
      </section>
    </>
  );
}
