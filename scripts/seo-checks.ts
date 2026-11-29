// The SEO panel's rules, checked on the throwaway database of the acceptance run.
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";

export async function seoChecks(check: (name: string, fn: () => Promise<void>) => Promise<void>) {
  const d = await import("../src/db");
  const T = await import("../src/lib/seo/types");
  const S = await import("../src/lib/seo/site-types");
  const H = await import("../src/lib/seo/html");
  const Store = await import("../src/lib/seo/store");
  const P = await import("../src/lib/seo/pages");
  const M = await import("../src/lib/seo/meta");
  const B = await import("../src/lib/seo/blog");
  const Backup = await import("../src/lib/seo/backup");
  const Media = await import("../src/lib/seo/media");
  const { pageTexts, fetchPage } = await import("../src/lib/seo/fetch");
  const { robotsRules } = await import("../src/lib/seo/robots");
  const { sitemapEntries } = await import("../src/lib/seo/sitemap");
  const { audit } = await import("../src/lib/seo/audit");
  const { autoLlms } = await import("../src/lib/seo/llms");
  const who = "seo@example.test";

  console.log("\nSEO panel");
  await check("pasted and typed HTML cannot carry scripts or unsafe links", async () => {
    const dirty = `<h2 onclick="x()">Hi</h2><script>alert(1)</script><p style="color:red">A <a href="javascript:alert(1)">bad</a> <a href=" https://example.com" target="_blank" rel="nofollow">good</a></p><img src="x" onerror="alert(1)"><iframe src="//evil"></iframe><div class="callout">Note</div><a href="//evil.example">x</a><p>&lt;script&gt;</p>`;
    const out = H.sanitize(dirty);
    assert.ok(!/script>alert|onclick|onerror|javascript:|iframe|style=|\/\/evil/i.test(out), out);
    assert.ok(out.includes("<h2>Hi</h2>") && out.includes('<div class="callout">Note</div>') && out.includes("&lt;script&gt;"), out);
    assert.equal(H.sanitize(out), out, "cleaning twice changed the text");
    const page = T.cleanPage({ canonical: "javascript:alert(1)", extra: "<script>x</script><p>ok</p>", meta: [{ key: "a\"><script>", content: "x" }, { key: "author", content: "Musab" }] }, H.sanitize);
    assert.equal(page.canonical, ""); assert.equal(page.extra, "<p>ok</p>"); assert.equal(page.meta.length, 1);
    assert.equal(S.cleanEdit({ tool: "links", kind: "link", path: "/", find: "x", to: "javascript:alert(1)" }), null);
    assert.equal(S.cleanTags({ ga4: "G-ABC123');alert(1)//" }).ga4, "");
  });
  await check("structured data is built from the form, and broken custom JSON is left out", async () => {
    const faq = T.cleanBlock({ type: "faq", fields: { items: [{ q: "Q?", a: "A." }, { q: "", a: "" }] } })!;
    assert.deepEqual((T.buildSchema(faq) as { mainEntity: unknown[] }).mainEntity.length, 1);
    assert.equal(T.buildSchema(T.cleanBlock({ type: "custom", raw: "{oops" })!), null);
    assert.equal(T.buildSchema({ ...faq, enabled: false }), null);
    assert.equal(T.cleanBlock({ type: "nonsense" }), null);
    for (const type of Object.keys(T.SCHEMA_TYPES)) assert.doesNotThrow(() => T.buildSchema(T.cleanBlock({ type })!), type);
  });
  await check("a saved page overrides the built-in head, can be hidden, and can be restored", async () => {
    const path = "/leather/about";
    const page = (await P.findPage(path))!;
    assert.equal(page.fullTitle, "About the factory | Musab Leather");
    assert.equal(await P.findPage("/leather/nothing-here"), null);
    assert.equal((await M.seoMeta(path)).title && ((await M.seoMeta(path)).title as { absolute: string }).absolute, page.fullTitle);
    assert.equal(await Store.savePageSeo(path, { title: "Our leather factory in Sialkot", robots: { noindex: true }, sitemap: { priority: "0.3" } }, who, "test"), true);
    assert.equal(await Store.savePageSeo(path, await Store.getPageSeo(path), who, "test"), false);
    const meta = await M.seoMeta(path);
    assert.equal((meta.title as { absolute: string }).absolute, "Our leather factory in Sialkot");
    assert.equal((meta.robots as { index: boolean }).index, false);
    assert.equal((await sitemapEntries()).find((e) => e.path === path)!.included, false);
    const [h] = await d.db.select().from(d.seoHistory).where(eq(d.seoHistory.path, path));
    await Store.restorePage(h.id, who);
    assert.equal((await d.db.select().from(d.seoPages).where(eq(d.seoPages.path, path))).length, 0);
  });
  await check("hiding the whole site closes robots.txt, the sitemap and llms.txt", async () => {
    await Store.saveSetting("global", S.cleanGlobal({ hideSite: true }), who, "test");
    assert.deepEqual((await robotsRules()).rules, [{ userAgent: "*", disallow: ["/"] }]);
    assert.ok((await sitemapEntries()).every((e) => !e.included));
    assert.ok(!(await autoLlms()).includes("]("));
    await Store.saveSetting("global", S.cleanGlobal({}), who, "test");
    await Store.saveSetting("robots", S.cleanRobots({ bots: [{ agent: "GPTBot", disallow: "/" }] }), who, "test");
    const bot = (await robotsRules()).rules[1] as { disallow: string[] };
    assert.ok(bot.disallow.includes("/admin") && bot.disallow.includes("/seopanel") && bot.disallow.includes("/"));
    assert.ok((await autoLlms()).includes("## Leather goods"));
  });
  await check("redirects refuse loops, private areas and unsafe targets", async () => {
    await Store.addRedirect({ source: "https://example.com/old/?a=1", target: "/middle", code: 301 }, who);
    await Store.addRedirect({ source: "/middle", target: "/leather", code: 302 }, who);
    await assert.rejects(Store.addRedirect({ source: "/leather", target: "/old", code: 301 }, who), /loop/);
    await assert.rejects(Store.addRedirect({ source: "/admin/leads", target: "/", code: 301 }, who), /cannot be redirected/);
    await assert.rejects(Store.addRedirect({ source: "/x", target: "javascript:alert(1)", code: 301 }, who), /new address/);
    await assert.rejects(Store.addRedirect({ source: "/x", target: "/x/", code: 301 }, who), /itself/);
    assert.equal((await Store.listRedirects()).find((r) => r.target === "/middle")!.source, "/old");
    const report = await audit();
    assert.ok(report.find((g) => g.title === "Redirect chains")!.items.length);
    assert.ok(report.find((g) => g.title === "Redirects on live pages") !== undefined);
  });
  await check("blog posts: import, schedule, change address and delete", async () => {
    const before = (await B.sitePosts("clothing")).map((p) => p.slug).sort();
    await B.importPosts(who);
    assert.deepEqual((await B.sitePosts("clothing")).map((p) => p.slug).sort(), before);
    assert.equal(await B.importPosts(who), 0);
    const input = { id: null, business: "surgical", title: "Choosing steel", slug: "", excerpt: "", body: "<p>Words here.</p><script>x</script>", status: "scheduled", publishAt: new Date(Date.now() + 3_600_000), data: { featured: true } };
    const made = await B.savePost(input, who);
    assert.ok(!(await B.sitePosts("surgical")).some((p) => p.slug === "choosing-steel"), "a scheduled post is already public");
    await assert.rejects(B.savePost({ ...input, publishAt: new Date(0) }, who), /future|address/);
    await B.savePost({ ...input, id: made.id, status: "published" }, who);
    const live = (await B.sitePosts("surgical")).find((p) => p.slug === "choosing-steel")!;
    assert.equal(live.html, "<p>Words here.</p>");
    assert.ok((await P.findPage("/surgical/blog/choosing-steel")) !== undefined);
    const moved = await B.savePost({ ...input, id: made.id, status: "published", slug: "steel-grades" }, who);
    assert.match(moved.message, /redirects/);
    const rule = (await Store.listRedirects()).find((r) => r.source === "/surgical/blog/choosing-steel")!;
    assert.equal(rule.target, "/surgical/blog/steel-grades"); assert.equal(rule.code, 301);
    await assert.rejects(B.savePost({ ...input, title: "Other", slug: "steel-grades" }, who), /already uses/);
    await B.deletePost(made.id, who);
    assert.ok(!(await B.sitePosts("surgical")).some((p) => p.slug === "steel-grades"));
    const [first] = (await B.listBlog()).filter((r) => r.slug === "clothing");
    await B.deletePost(first.post.id, who);
    assert.ok(!(await B.sitePosts("clothing")).some((p) => p.slug === first.post.slug), "a deleted built-in post came back");
  });
  await check("the media library takes real pictures only and keeps those in use", async () => {
    await assert.rejects(Media.upload("x.svg", Buffer.from("<svg onload=alert(1)>"), who), /not a JPG/);
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
    const made = await Media.upload("a.png", png, who);
    assert.match(made.url, /^\/api\/seo-media\/[\w-]+\.png$/);
    await assert.rejects(Media.addAddress("javascript:alert(1)", "", who), /https/);
    await Store.savePageSeo("/", { og: { image: made.url } }, who, "test");
    const id = (await Media.stored())[0].id!;
    await assert.rejects(Media.remove(id, who), /used here/);
    await Store.savePageSeo("/", {}, who, "test");
    await Media.remove(id, who);
  });
  await check("page texts are counted the way the browser applies them", async () => {
    const items = pageTexts('<html><body><header><a href="/">Home</a></header><section aria-label="Intro"><h1>Home</h1><p>Minimum <!-- -->100<!-- --> pieces</p><input placeholder="Your name"><img src="/a.png" alt="A"><script>Home</script></section></body></html>');
    assert.deepEqual(items.filter((i) => i.find === "Home").map((i) => [i.section, i.nth]), [["Header", 0], ["Intro", 1]]);
    assert.ok(items.some((i) => i.kind === "placeholder") && items.some((i) => i.kind === "alt" && i.find === "/a.png"));
    for (const bad of ["//evil.example", "https://evil.example/", "evil", "/\\evil.example"]) await assert.rejects(fetchPage(bad), Error, bad);
  });
  await check("a backup restores what it holds, and cleans what it is given", async () => {
    await Store.savePageSeo("/leather", { title: "Kept title" }, who, "test");
    await Store.saveSetting("llms", { text: "# Mine" }, who, "test");
    const copy = await Backup.exportAll();
    await Store.savePageSeo("/leather", {}, who, "test");
    await Store.saveSetting("llms", { text: "" }, who, "test");
    await d.db.delete(d.seoRedirects);
    await Backup.importAll(JSON.stringify(copy), who);
    assert.equal((await Store.getPageSeo("/leather")).title, "Kept title");
    assert.equal(await Store.getLlms(), "# Mine");
    assert.equal((await Store.listRedirects()).length, copy.redirects.length);
    await assert.rejects(Backup.importAll("{}", who), /not made by/);
    await assert.rejects(Backup.importAll(JSON.stringify({ ...copy, redirects: [{ source: "/admin", target: "/" }] }), who), /Redirect 1/);
    await Backup.importAll(JSON.stringify({ format: "musab-seo", version: 1, posts: [{ category: "leather", title: "T", body: "<p>ok</p><script>bad()</script>" }] }), who);
    assert.equal((await B.listBlog()).find((r) => r.post.title === "T")!.post.body, "<p>ok</p>");
  });
}
