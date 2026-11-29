"use server";
import { requireSeo } from "@/lib/seo/auth";
import { findPage } from "@/lib/seo/pages";
import { getContent, getEdits, saveSetting } from "@/lib/seo/store";
import { cleanContent, cleanEdit, type Edit } from "@/lib/seo/site-types";
import { result } from "./run";

const parse = (json: string): unknown => { try { return JSON.parse(json); } catch { throw new Error("The form did not arrive whole. Try again."); } };
const valid = async (path: string) => { if (path !== "*" && !(await findPage(path))) throw new Error("That page no longer exists."); };
const many = (raw: unknown) => {
  if (!Array.isArray(raw) || raw.length > 600) throw new Error("Too many changes at once.");
  return raw.map((r) => { const e = cleanEdit(r); if (!e) throw new Error("A change is incomplete: check that nothing is empty and that links start with / or https://."); return e; });
};

/** Content Manager: replaces all of one page's text changes and picture changes. */
export async function saveContentEdits(path: string, json: string) {
  const user = await requireSeo();
  return result(async () => {
    await valid(path);
    const own = many(parse(json)).filter((e) => e.path === path && (e.tool === "content" || e.tool === "images"));
    const rest = (await getEdits()).filter((e) => !(e.path === path && (e.tool === "content" || e.tool === "images")));
    if (rest.length + own.length > 1500) throw new Error("The site has too many browser changes. Remove some first.");
    await saveSetting("edits", { list: [...rest, ...own] }, user.email, `Content saved: ${path}`);
    return "Saved.";
  });
}
/** Text Editor and Page Links: adds, changes or removes single rules. */
export async function saveRule(json: string) {
  const user = await requireSeo();
  return result(async () => {
    const [edit] = many([parse(json)]);
    await valid(edit.path);
    if (edit.tool !== "text" && edit.tool !== "links") throw new Error("Unknown kind of change.");
    if (edit.tool === "links" && edit.path === "*") throw new Error("Links are added one page at a time.");
    const all = await getEdits(), i = all.findIndex((e) => e.id === edit.id);
    const next = i >= 0 ? all.map((e, k) => (k === i ? edit : e)) : [...all, edit];
    if (next.length > 1500) throw new Error("The site has too many browser changes. Remove some first.");
    await saveSetting("edits", { list: next }, user.email, `${edit.tool === "links" ? "Link" : "Text change"} saved: “${edit.find.slice(0, 60)}”`);
    return "Saved.";
  });
}
export async function removeRule(id: string) {
  const user = await requireSeo();
  return result(async () => {
    const all = await getEdits(), gone = all.find((e: Edit) => e.id === id);
    if (!gone) return "Already removed.";
    await saveSetting("edits", { list: all.filter((e) => e.id !== id) }, user.email, `${gone.tool === "links" ? "Link" : "Text change"} removed: “${gone.find.slice(0, 60)}”`);
    return "Removed. The original is back on the page.";
  });
}

/** Content Manager "Page data": written into the page on the server, so it is in the page source. */
export async function saveContentData(path: string, json: string) {
  const user = await requireSeo();
  return result(async () => {
    await valid(path);
    const all = await getContent(), next = cleanContent(parse(json));
    if (Object.keys(next).length) all[path] = next; else delete all[path];
    await saveSetting("content", all, user.email, `Page data saved: ${path}`);
    return Object.keys(next).length ? "Saved." : "Back to the built-in content.";
  });
}
