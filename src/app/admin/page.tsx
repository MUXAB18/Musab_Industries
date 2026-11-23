import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listQuotes } from "@/lib/quotes";
import { logout, updateStatus } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quote inbox", robots: { index: false, follow: false } };

export default async function Admin() {
  if (!(await isAdmin())) redirect("/admin/login");
  const quotes = await listQuotes();
  return (
    <main className="admin dark">
      <div className="wrap">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "2.4rem" }}>Quote requests ({quotes.length})</h1>
          <form action={logout}><button className="btn btn-ghost">Log out</button></form>
        </div>
        {quotes.length === 0 ? <p className="lede">No requests yet.</p> : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><th>Received</th><th>Contact</th><th>Request</th><th>Status</th></tr></thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td>{new Date(q.createdAt).toLocaleString("en-GB")}</td>
                    <td><b>{q.name}</b><br />{q.company}<br /><a className="link-draw" href={`mailto:${q.email}`}>{q.email}</a>{q.phone ? <><br />{q.phone}</> : null}</td>
                    <td><b>{q.category}</b> · {q.quantity.toLocaleString("en-GB")} pcs<br /><span style={{ color: "var(--muted)", whiteSpace: "pre-wrap" }}>{q.details}</span>{q.files?.length ? <><br />{q.files.map((f) => <a key={f} href={`/admin/file/${q.id}/${f}`} style={{ marginRight: 12 }}>{f}</a>)}</> : null}</td>
                    <td>
                      <form action={updateStatus} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <input type="hidden" name="id" value={q.id} />
                        <select name="status" defaultValue={q.status} aria-label="Status" style={{ background: "var(--bg)", border: "1px solid var(--line)", padding: "8px", borderRadius: 4 }}>
                          {["new", "contacted", "quoted", "closed"].map((s) => <option key={s}>{s}</option>)}
                        </select>
                        <button className="btn btn-ghost" style={{ minHeight: 40, padding: "0 14px" }}>Save</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
