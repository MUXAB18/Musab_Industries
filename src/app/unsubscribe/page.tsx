import { redirect } from "next/navigation";
import { unsubscribe, validToken } from "@/lib/unsubscribe";

export const dynamic = "force-dynamic";
export const metadata = { title: "Email preferences", robots: { index: false, follow: false } };

async function confirm(form: FormData) {
  "use server";
  const lead = Number(form.get("lead")), t = String(form.get("t"));
  if (!validToken(lead, t)) redirect("/unsubscribe");
  await unsubscribe(lead);
  redirect("/unsubscribe?done=1");
}

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ lead?: string; t?: string; done?: string }> }) {
  const { lead, t, done } = await searchParams;
  const ok = !!lead && !!t && validToken(Number(lead), t);
  return (
    <main id="main" className="dark" style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 460, textAlign: "center" }}>
        {done ? (<><h1 style={{ fontSize: "2rem" }}>You are unsubscribed</h1><p className="lede" style={{ marginInline: "auto" }}>We will not send you any more follow-up emails.</p></>)
          : ok ? (
            <form action={confirm}>
              <h1 style={{ fontSize: "2rem" }}>Stop follow-up emails?</h1>
              <p className="lede" style={{ margin: "16px auto 28px" }}>We will stop sending reminders about your quote request.</p>
              <input type="hidden" name="lead" value={lead} /><input type="hidden" name="t" value={t} />
              <button className="btn btn-primary">Unsubscribe</button>
            </form>
          ) : (<><h1 style={{ fontSize: "2rem" }}>This link is not valid</h1><p className="lede" style={{ marginInline: "auto" }}>Reply to any of our emails and we will remove you.</p></>)}
      </div>
    </main>
  );
}
