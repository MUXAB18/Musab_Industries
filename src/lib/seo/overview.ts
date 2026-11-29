// Every page with its effective values and score, used by the dashboard, lists and reports.
import { allPages } from "./pages";
import { allPageSeo, getGlobal } from "./store";
import { effective } from "./meta";
import { checks, emptyPage, score } from "./types";

export async function overview() {
  const [pages, saved, g] = await Promise.all([allPages(), allPageSeo(), getGlobal()]);
  return {
    global: g,
    rows: pages.map((page) => {
      const seo = saved.get(page.path) ?? emptyPage(), e = effective(page, seo, g);
      return { page, seo, e, custom: saved.has(page.path), score: score(e), checks: checks(e) };
    }),
  };
}
export type Row = Awaited<ReturnType<typeof overview>>["rows"][number];
