"use server";
import { requireSeo } from "@/lib/seo/auth";
import { findPage } from "@/lib/seo/pages";
import { getEdits, getPageSeo, savePageSeo, saveSetting } from "@/lib/seo/store";
import { cleanEdit, type Edit } from "@/lib/seo/site-types";
import { emptyPage, line, rec } from "@/lib/seo/types";
import { result } from "./run";

const known = async (path: string) => { const p = await findPage(path); if (!p) throw new Error("That page no longer exists."); return p; };
const imageEdit = (e: Edit, path: string) => e.tool === "images" && e.path === path;

/** Saves one page's settings, and the pictures changed on its Images tab. */
export async function savePage(path: string, json: string, images: string | null) {
  const user = await requireSeo();
  return result(async () => {
    await known(path);
    let data: unknown, pictures: { src: string; to: string; alt: string; was: string }[] | null = null;
    try { data = JSON.parse(json); if (images !== null) pictures = JSON.parse(images); } catch { throw new Error("The form did not arrive whole. Try again."); }
    let changed = await savePageSeo(path, data, user.email, "Page SEO saved");
    if (Array.isArray(pictures)) {
      const all = await getEdits();
      const own = pictures.flatMap((p) => [
        p.to && p.to !== p.src ? cleanEdit({ id: `src-${p.src}`.slice(0, 40), tool: "images", kind: "src", path, find: p.src, to: p.to }) : null,
        // A description belongs to the picture as it first appeared, so it is recognised after a swap too.
        p.alt !== p.was ? cleanEdit({ id: `alt-${p.src}`.slice(0, 40), tool: "images", kind: "alt", path, find: p.src, to: p.alt }) : null,
      ]).filter((e): e is Edit => !!e);
      // Pictures not listed this time keep their changes.
      const listed = new Set(pictures.map((p) => p.src));
      const next = [...all.filter((e) => !(imageEdit(e, path) && listed.has(e.find))), ...own];
      if (JSON.stringify(next) !== JSON.stringify(all)) { await saveSetting("edits", { list: next }, user.email, `Pictures changed: ${path}`); changed = true; }
    }
    return changed ? "Saved. The website shows the change within a minute." : "Nothing changed.";
  });
}

export async function resetPage(path: string) {
  const user = await requireSeo();
  return result(async () => {
    await known(path);
    const changed = await savePageSeo(path, emptyPage(), user.email, "Page SEO reset");
    const all = await getEdits(), next = all.filter((e) => !imageEdit(e, path));
    if (next.length !== all.length) await saveSetting("edits", { list: next }, user.email, `Pictures reset: ${path}`);
    return changed || next.length !== all.length ? "Reset to the built-in values. Page SEO changes can be restored under Activity." : "There was nothing to reset.";
  });
}

export async function saveBulk(json: string) {
  const user = await requireSeo();
  return result(async () => {
    let rows: unknown;
    try { rows = JSON.parse(json); } catch { throw new Error("The form did not arrive whole. Try again."); }
    if (!Array.isArray(rows) || rows.length > 500) throw new Error("Too many rows at once.");
    let n = 0;
    for (const raw of rows) {
      const r = rec(raw), path = line(r.path);
      await known(path);
      if (await savePageSeo(path, { ...(await getPageSeo(path)), title: line(r.title, 200), description: line(r.description, 400) }, user.email, "Bulk edit")) n++;
    }
    return n ? `${n} page(s) saved.` : "Nothing changed.";
  });
}
