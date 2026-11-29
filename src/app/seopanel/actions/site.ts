"use server";
import { requireSeo } from "@/lib/seo/auth";
import { getLayouts, saveSetting } from "@/lib/seo/store";
import { BUSINESS_FIELDS, NETWORKS, TRACKERS, VERIFICATIONS, cleanGlobal, cleanTags } from "@/lib/seo/site-types";
import { cleanFooter, cleanHeader, defaultFooter, defaultHeader } from "@/lib/seo/layout";
import { isSlug } from "@/config/businesses";
import { categoryName } from "@/lib/categories";
import { metaTag, rec } from "@/lib/seo/types";
import { attempt } from "@/app/admin/actions/attempt";
import { str } from "@/app/admin/actions/util";
import { result } from "./run";

/** Nothing typed is thrown away quietly: a value that does not fit its pattern stops the save. */
const rejected = (form: FormData, names: string[], cleaned: Record<string, unknown>) =>
  names.filter((n) => str(form, n) && !cleaned[n.split(".").pop()!]);

export async function saveGlobal(form: FormData) {
  const user = await requireSeo("owner");
  return attempt(async () => {
    const typed = str(form, "meta").split("\n").map((l) => l.trim()).filter(Boolean);
    const meta = typed.map((l) => { const m = /^(?:(property|name)\s+)?([\w:.-]+)\s*=\s*(.+)$/.exec(l); const tag = m && metaTag({ attr: m[1], key: m[2], content: m[3] }); if (!tag) throw new Error(`Meta tag line “${l.slice(0, 60)}” is not in the form name = value.`); return tag; });
    const value = cleanGlobal({
      ...Object.fromEntries(["siteName", "titleTemplate", "xHandle", "shareImage", "title", "description", "keywords"].map((k) => [k, str(form, k)])),
      business: Object.fromEntries([...BUSINESS_FIELDS.map(([k]) => k), "description", "profiles"].map((k) => [k, str(form, `business.${k}`)])),
      social: Object.fromEntries(NETWORKS.map((n) => [n, str(form, `social.${n}`)])),
      hideSite: form.get("hideSite") === "on", richPins: form.get("richPins") === "on", meta,
    });
    if (str(form, "titleTemplate") && !value.titleTemplate) throw new Error("The title template needs %s where the page title goes.");
    const bad = [
      ...rejected(form, ["xHandle", "shareImage"], value), ...rejected(form, ["business.logo"], value.business), ...rejected(form, NETWORKS.map((n) => `social.${n}`), value.social),
    ];
    if (bad.length) throw new Error(`Check these fields: ${bad.join(", ")}. Addresses start with https:// or /.`);
    await saveSetting("global", value, user.email, value.hideSite ? "Global settings saved: WHOLE SITE HIDDEN" : "Global settings saved");
    return ["/seopanel/settings", "Saved."];
  });
}

export async function saveTagSettings(form: FormData) {
  const user = await requireSeo("owner");
  return attempt(async () => {
    const names = [...TRACKERS.map((t) => t.key), ...VERIFICATIONS.map((v) => v.key), "head", "body"];
    const value = cleanTags(Object.fromEntries(names.map((n) => [n, String(form.get(n) ?? "")])));
    // A verification box also accepts the whole tag that Google or Bing shows.
    for (const v of VERIFICATIONS) {
      const pasted = /content\s*=\s*["']([^"']+)["']/.exec(str(form, v.key))?.[1];
      if (pasted) value[v.key] = cleanTags({ [v.key]: pasted })[v.key];
    }
    const bad = [...TRACKERS, ...VERIFICATIONS].filter((t) => str(form, t.key) && !value[t.key]).map((t) => t.label);
    if (bad.length) throw new Error(`These do not look right: ${bad.join(", ")}. Paste only the ID.`);
    await saveSetting("tags", value, user.email, "Analytics and tags saved");
    return ["/seopanel/tags", "Saved. Trackers start only after a visitor accepts analytics cookies."];
  });
}

export async function saveLayout(slug: string, part: "header" | "footer", json: string | null) {
  const user = await requireSeo();
  return result(async () => {
    if (!isSlug(slug) || (part !== "header" && part !== "footer")) throw new Error("Unknown part of the layout.");
    const all = await getLayouts(), own = { ...all[slug] };
    if (json === null) delete own[part];
    else {
      let raw: Record<string, unknown>;
      try { raw = rec(JSON.parse(json)); } catch { throw new Error("The form did not arrive whole. Try again."); }
      const cleaned = part === "header" ? cleanHeader(raw, defaultHeader(slug)) : cleanFooter(raw, defaultFooter(slug));
      // A line that would be dropped is reported instead.
      const count = (v: unknown) => (Array.isArray(v) ? v.length : 0);
      const lists = part === "header" ? ["bar", "menu"] : ["legal", "columns"];
      for (const k of lists) if (count(raw[k]) !== count((cleaned as unknown as Record<string, unknown>)[k])) throw new Error("Every link needs words and an address starting with /, # or https://. Every column needs a heading and a link.");
      if (part === "footer") for (const c of raw.columns as { links?: unknown[] }[]) if ((cleaned as ReturnType<typeof cleanFooter>).columns.reduce((a, x) => a + x.links.length, 0) !== (raw.columns as typeof c[]).reduce((a, x) => a + count(x.links), 0)) throw new Error("A footer link is missing its words or has a bad address.");
      Object.assign(own, { [part]: cleaned });
    }
    await saveSetting("layout", { ...all, [slug]: own }, user.email, `${categoryName(slug)} ${part} ${json === null ? "reset to original" : "saved"}`);
    return json === null ? "Back to the original." : "Saved.";
  });
}
