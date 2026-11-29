import { requireSeo } from "@/lib/seo/auth";
import { overview } from "@/lib/seo/overview";
import { SECTIONS } from "@/lib/seo/pages";
import { effective } from "@/lib/seo/meta";
import { emptyPage } from "@/lib/seo/types";
import BulkEditor from "@/components/seopanel/BulkEditor";
import { Title } from "@/components/admin/ui";

export default async function Bulk() {
  await requireSeo();
  const { rows, global } = await overview();
  return (
    <>
      <Title>Bulk Meta Editor</Title>
      <BulkEditor sections={SECTIONS} initial={rows.map((r) => {
        const base = effective(r.page, emptyPage(), global);
        return { path: r.page.path, label: r.page.label, section: r.page.section, title: r.seo.title, description: r.seo.description, defaultTitle: base.title, defaultDescription: base.description };
      })} />
    </>
  );
}
