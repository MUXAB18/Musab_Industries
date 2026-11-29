// Applies the panel's browser-side changes to a page, and can take every one of them back.
import type { Edit } from "@/lib/seo/site-types";

const SKIP = "script,style,noscript,template,textarea,[data-seo-skip],.consent";
export function textNodes(root: HTMLElement) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue?.trim() && !n.parentElement?.closest(SKIP) && !n.parentElement?.closest("svg") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const out: Text[] = [];
  while (walker.nextNode()) out.push(walker.currentNode as Text);
  return out;
}

/** Only text nodes the page already has are changed in place; anything new is inserted beside them, so React keeps working. */
export function applyEdits(doc: Document, edits: Edit[]) {
  const undo: (() => void)[] = [];
  const setText = (node: Text, next: string) => {
    const was = node.nodeValue ?? "";
    node.nodeValue = next;
    undo.push(() => { if (node.nodeValue === next) node.nodeValue = was; });
  };
  const setAttr = (el: Element, name: string, next: string) => {
    const was = el.getAttribute(name);
    el.setAttribute(name, next);
    undo.push(() => { if (el.getAttribute(name) === next) { if (was === null) el.removeAttribute(name); else el.setAttribute(name, was); } });
  };
  for (const e of edits) {
    if (e.kind === "alt" || e.kind === "src") {
      for (const img of doc.querySelectorAll("img")) {
        // The picture is recognised by the address it had before any change.
        const original = img.getAttribute("data-seo-src") ?? img.getAttribute("src");
        if (original !== e.find) continue;
        if (e.kind === "src") { setAttr(img, "data-seo-src", original); setAttr(img, "src", e.to); if (img.hasAttribute("srcset")) setAttr(img, "srcset", ""); }
        else setAttr(img, "alt", e.to);
      }
    } else if (e.kind === "placeholder") {
      for (const el of doc.querySelectorAll("[placeholder]")) if (el.getAttribute("placeholder") === e.find) setAttr(el, "placeholder", e.to);
    } else if (e.kind === "text") {
      let n = 0;
      for (const node of textNodes(doc.body)) {
        const value = node.nodeValue!;
        if (value.trim() !== e.find) continue;
        if (e.nth === null || n === e.nth) setText(node, value.replace(e.find, () => e.to));
        n++;
      }
    } else {
      let n = 0;
      for (const node of textNodes(doc.body)) {
        if (e.kind === "link" && node.parentElement?.closest("a,button,label,summary")) continue;
        const value = node.nodeValue!;
        const hits: number[] = [];
        for (let i = value.indexOf(e.find); i >= 0; i = value.indexOf(e.find, i + e.find.length)) { if (e.nth === null || n === e.nth) hits.push(i); n++; }
        if (!hits.length) continue;
        if (e.kind === "replace") {
          let out = "", at = 0;
          for (const i of hits) { out += value.slice(at, i) + e.to; at = i + e.find.length; }
          setText(node, out + value.slice(at));
        } else {
          const added: ChildNode[] = [];
          let at = hits[0] + e.find.length;
          for (let k = 0; k < hits.length; k++) {
            const a = doc.createElement("a");
            a.href = e.to; a.textContent = e.find; a.className = "seo-link";
            if (e.newTab) a.target = "_blank";
            const rel = [e.newTab ? "noopener" : "", e.nofollow ? "nofollow" : ""].filter(Boolean).join(" ");
            if (rel) a.rel = rel;
            const next = k + 1 < hits.length ? hits[k + 1] : value.length;
            added.push(a, doc.createTextNode(value.slice(at, next)));
            at = next + e.find.length;
          }
          setText(node, value.slice(0, hits[0]));
          let after: ChildNode = node;
          for (const x of added) { after.after(x); after = x; }
          undo.push(() => added.forEach((x) => x.remove()));
        }
      }
    }
  }
  return () => { for (let i = undo.length - 1; i >= 0; i--) undo[i](); };
}
