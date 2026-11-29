import { requireSeo } from "@/lib/seo/auth";
import { historyPaths, recentActivity } from "@/lib/seo/store";
import { restore } from "../../actions/tools";
import { EditLink } from "@/components/seopanel/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title, fmt } from "@/components/admin/ui";

export default async function Activity({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo();
  const rows = await recentActivity(150);
  const paths = await historyPaths(rows.map((r) => r.historyId).filter((x): x is number => !!x));
  return (
    <>
      <Title>Activity and Undo</Title>
      <Flash q={await searchParams} />
      <p className="a-muted">The last 150 changes. Page SEO changes can be undone: “Restore” brings back the settings as they were just before that change. Other changes cannot be undone here.</p>
      <section className="a-card">
        {rows.length ? <div className="a-scroll"><table><thead><tr><th>When</th><th>What</th><th>Who</th><th>Undo</th></tr></thead><tbody>
          {rows.map((r) => {
            const path = paths.find((p) => p.id === r.historyId)?.path;
            return (
              <tr key={r.id}><td>{fmt(r.createdAt)}</td><td className="a-break">{r.action}{path && <> · <EditLink path={path}>Open</EditLink></>}</td><td>{r.actor}</td>
                <td>{path ? <form action={restore}><input type="hidden" name="id" value={r.historyId!} /><Submit className="a-btn ghost" confirm={`Put ${path} back to how it was before this change?`}>Restore</Submit></form> : "-"}</td></tr>
            );
          })}
        </tbody></table></div> : <p className="a-muted">Nothing has been changed yet.</p>}
      </section>
    </>
  );
}
