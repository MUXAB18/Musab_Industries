import { requireSeo } from "@/lib/seo/auth";
import { getGlobal, getLlms } from "@/lib/seo/store";
import { autoLlms } from "@/lib/seo/llms";
import { saveLlms } from "../../actions/technical";
import { Hidden } from "@/components/seopanel/ui";
import Submit from "@/components/admin/Submit";
import { Flash, Title } from "@/components/admin/ui";

export default async function Llms({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireSeo();
  const [own, auto, g] = await Promise.all([getLlms(), autoLlms(), getGlobal()]);
  return (
    <>
      <Title actions={<a href="/llms.txt" target="_blank" rel="noreferrer" className="a-btn ghost">Open llms.txt</a>}>llms.txt for AI assistants</Title>
      <Flash q={await searchParams} />
      <Hidden on={g.hideSite} />
      <div className="a-cols">
        <form action={saveLlms} className="a-card a-form" key={own}>
          <h2>Your summary</h2>
          <p className="a-muted">Leave it empty to write the file automatically from your pages. Search engines such as Google do not use this file.</p>
          <label>Text<textarea name="text" rows={20} className="sp-code" defaultValue={own} placeholder="# Musab Industries…" /></label>
          <div className="a-row"><Submit name="intent" value="save">Save</Submit>{own && <Submit className="a-btn ghost" name="intent" value="auto" confirm="Drop your text and use the automatic one?">Use automatic</Submit>}</div>
        </form>
        <section className="a-card"><h2>{own ? "Automatic version (not in use)" : "In use now: automatic"}</h2><pre className="a-pre" style={{ maxHeight: 520 }}>{auto}</pre></section>
      </div>
    </>
  );
}
