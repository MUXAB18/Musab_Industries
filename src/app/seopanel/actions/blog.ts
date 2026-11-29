"use server";
import { requireSeo } from "@/lib/seo/auth";
import { deletePost, importPosts, savePost, setPostStatus } from "@/lib/seo/blog";
import { parseInput } from "@/lib/social-time";
import { line, rec } from "@/lib/seo/types";
import { done, str } from "@/app/admin/actions/util";
import { readable, refresh, run } from "./run";

export async function saveBlog(json: string): Promise<{ ok: boolean; message: string; id?: number }> {
  const user = await requireSeo();
  try {
    const v = rec(JSON.parse(json));
    const r = await savePost({
      id: Number(v.id) || null, business: line(v.business, 20), title: line(v.title, 200), slug: line(v.slug, 100), excerpt: line(v.excerpt, 400),
      body: typeof v.body === "string" ? v.body : "", status: line(v.status, 20), publishAt: parseInput(line(v.publishAt, 25)), data: v.data,
    }, user.email);
    refresh();
    return { ok: true, ...r };
  } catch (e) { return { ok: false, message: await readable(e) }; }
}
export async function blogAction(form: FormData) {
  const user = await requireSeo();
  const id = Number(form.get("id")), intent = str(form, "intent");
  await run("/seopanel/blog", async () => {
    if (intent === "delete") { await deletePost(id, user.email); return "Post deleted."; }
    if (intent !== "publish" && intent !== "unpublish") throw new Error("Unknown action.");
    await setPostStatus(id, intent === "publish", user.email);
    return intent === "publish" ? "Post published." : "Post taken off the website. It is a draft now.";
  });
}
export async function importBlog() {
  const user = await requireSeo();
  await run("/seopanel/blog", async () => {
    const n = await importPosts(user.email);
    return n ? `${n} post(s) copied into the Blog Manager. The website shows the same posts as before.` : "Every built-in post is already here.";
  });
}
export async function deleteFromEditor(form: FormData) {
  const user = await requireSeo();
  try { await deletePost(Number(form.get("id")), user.email); } catch (e) { done("/seopanel/blog", await readable(e), true); }
  refresh(); done("/seopanel/blog", "Post deleted.");
}
