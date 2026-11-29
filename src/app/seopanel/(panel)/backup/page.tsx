import { requireSeo } from "@/lib/seo/auth";
import { importBackup } from "../../actions/tools";
import ActionForm from "@/components/admin/ActionForm";
import Icon from "@/components/admin/icons";
import { Flash, Title } from "@/components/admin/ui";

export default async function Backup({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireSeo();
  return (
    <>
      <Title>Backup and Import</Title>
      <Flash q={await searchParams} />
      <div className="a-cols">
        <section className="a-card"><h2>Download</h2>
          <p>The backup holds page SEO, content and text changes, page links, redirects, header and footer, blog posts, global settings, tags, robots.txt and llms.txt.</p>
          <p className="a-muted">Not included: picture files, products, leads, orders and activity history.</p>
          <a className="a-btn" href="/seopanel/backup/export?type=json"><Icon name="download" size={18} />Download JSON backup</a>
          <a className="a-btn ghost" href="/seopanel/backup/export?type=csv"><Icon name="download" size={18} />Titles and descriptions (CSV)</a>
        </section>
        <section className="a-card"><h2>Import</h2>
          {user.owner ? (
            <>
              <p className="a-muted">Pages, redirects and posts with the same address are replaced; others stay. Text changes, header and footer and settings are replaced by the file’s. Download a backup first.</p>
              <ActionForm action={importBackup} submit="Import backup">
                <label>Backup file (.json)<input name="file" type="file" accept="application/json,.json" required /></label>
                <label className="a-check"><input type="checkbox" name="sure" /> Replace matching settings with the file’s</label>
              </ActionForm>
            </>
          ) : <p className="a-muted">Only the owner can import a backup.</p>}
        </section>
      </div>
    </>
  );
}
