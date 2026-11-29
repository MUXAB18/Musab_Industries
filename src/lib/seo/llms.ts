import { GROUP_NAME } from "@/config/businesses";
import { allPages, ROOT, SECTIONS } from "./pages";
import { allPageSeo, getGlobal } from "./store";
import { absolute, effective } from "./meta";
import { emptyPage } from "./types";

/** The summary for AI assistants when none has been written by hand. */
export async function autoLlms() {
  const [pages, saved, g] = await Promise.all([allPages(), allPageSeo(), getGlobal()]);
  if (g.hideSite) return `# ${g.siteName || GROUP_NAME}\n`;
  const listed = pages.map((p) => ({ p, e: effective(p, saved.get(p.path) ?? emptyPage(), g) })).filter((x) => x.e.indexable);
  const parts = SECTIONS.map((s) => {
    const own = listed.filter((x) => x.p.section === s);
    return own.length ? `## ${s}\n\n${own.map((x) => `- [${x.e.title}](${absolute(x.e.canonical)}): ${x.e.description}`).join("\n")}` : "";
  }).filter(Boolean);
  return `# ${g.siteName || GROUP_NAME}\n\n> ${g.description || ROOT.description}\n\n${parts.join("\n\n")}\n`;
}
