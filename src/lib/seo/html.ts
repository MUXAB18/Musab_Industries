// A small HTML reader. It is used to check pages and to rebuild rich text from an allow list,
// so nothing a person types or pastes reaches the website as written.

export type Node = Element | { text: string };
export type Element = { tag: string; attrs: Record<string, string>; children: Node[] };
export const isElement = (n: Node): n is Element => "tag" in n;

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW = new Set(["script", "style", "textarea", "title"]);
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", middot: "·", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
export const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
  if (e[0] !== "#") return NAMED[e.toLowerCase()] ?? all;
  const n = parseInt(e.slice(e[1] === "x" || e[1] === "X" ? 2 : 1), e[1] === "x" || e[1] === "X" ? 16 : 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
});

export function parse(html: string): Element {
  const root: Element = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const token = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\/([a-zA-Z][\w:-]*)[^>]*>|<([a-zA-Z][\w:-]*)((?:\s*[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>`]+))?|\s*\/)*)\s*>/g;
  let at = 0, m: RegExpExecArray | null;
  const text = (to: number) => { if (to > at) stack[stack.length - 1].children.push({ text: decode(html.slice(at, to)) }); };
  while ((m = token.exec(html))) {
    text(m.index);
    at = token.lastIndex;
    if (m[1]) {
      const i = stack.map((e) => e.tag).lastIndexOf(m[1].toLowerCase());
      if (i > 0) stack.length = i;
    } else if (m[2]) {
      const tag = m[2].toLowerCase(), attrs: Record<string, string> = {};
      for (const a of m[3].matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g)) attrs[a[1].toLowerCase()] ??= decode(a[2] ?? a[3] ?? a[4] ?? "");
      const el: Element = { tag, attrs, children: [] };
      stack[stack.length - 1].children.push(el);
      if (RAW.has(tag)) {
        const end = new RegExp(`</${tag}[^>]*>`, "ig"); end.lastIndex = at;
        const close = end.exec(html), stop = close?.index ?? html.length;
        if (stop > at) el.children.push({ text: tag === "script" || tag === "style" ? html.slice(at, stop) : decode(html.slice(at, stop)) });
        at = token.lastIndex = close ? end.lastIndex : html.length;
      } else if (!VOID.has(tag) && !m[3].trim().endsWith("/")) stack.push(el);
    }
  }
  text(html.length);
  return root;
}

export function find(el: Element, match: (e: Element) => boolean, out: Element[] = []) {
  for (const c of el.children) if (isElement(c)) { if (match(c)) out.push(c); find(c, match, out); }
  return out;
}
export const textOf = (n: Node): string => (isElement(n) ? (n.tag === "script" || n.tag === "style" || n.tag === "svg" ? "" : n.children.map(textOf).join(" ")) : n.text);
export const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const KEEP: Record<string, string> = {
  p: "p", div: "div", h1: "h1", h2: "h2", h3: "h3", h4: "h3", strong: "strong", b: "strong", em: "em", i: "em", u: "u", ul: "ul", ol: "ol", li: "li",
  blockquote: "blockquote", a: "a", img: "img", hr: "hr", br: "br", table: "table", thead: "thead", tbody: "tbody", tr: "tr", td: "td", th: "th",
};
const DROP = new Set(["script", "style", "template", "iframe", "object", "embed", "svg", "math", "head", "title", "noscript", "select", "textarea"]);
const link = (u = "") => (/^(https?:\/\/|mailto:|tel:)[^\s"<>]+$/i.test(u) || /^(\/(?!\/)|#)[^\s"<>\\]*$/.test(u) ? u : "");

function write(n: Node): string {
  if (!isElement(n)) return escape(n.text);
  if (DROP.has(n.tag)) return "";
  const inner = n.children.map(write).join(""), tag = KEEP[n.tag];
  if (!tag) return inner;
  if (tag === "br" || tag === "hr") return `<${tag}>`;
  if (tag === "img") {
    const src = link(n.attrs.src);
    const size = (k: string) => (/^\d{1,4}$/.test(n.attrs[k] ?? "") ? ` ${k}="${n.attrs[k]}"` : "");
    return src && !/^(mailto|tel|#)/i.test(src) ? `<img src="${escape(src)}" alt="${escape(n.attrs.alt ?? "")}"${size("width")}${size("height")} loading="lazy">` : "";
  }
  if (tag === "a") {
    const href = link(n.attrs.href);
    if (!href) return inner;
    const blank = n.attrs.target === "_blank", rel = [blank ? "noopener" : "", /nofollow/.test(n.attrs.rel ?? "") ? "nofollow" : ""].filter(Boolean).join(" ");
    return `<a href="${escape(href)}"${blank ? ' target="_blank"' : ""}${rel ? ` rel="${rel}"` : ""}>${inner}</a>`;
  }
  // The only classes that mean anything on the website.
  if (tag === "div") return n.attrs.class === "callout" ? `<div class="callout">${inner}</div>` : /<(p|h\d|ul|ol|div|table|blockquote)[ >]/.test(inner) || !inner.trim() ? inner : `<p>${inner}</p>`;
  if (tag === "p") return inner.trim() ? `<p${n.attrs.class === "lead" ? ' class="lead"' : ""}>${inner}</p>` : "";
  return `<${tag}>${inner}</${tag}>`;
}
/** Rich text rebuilt from the allow list. */
export const sanitize = (html: string) => parse(html).children.map(write).join("").trim();
export const plain = (html: string) => clean(textOf(parse(html.replace(/<\/(p|h\d|li|div|blockquote|tr)>/gi, " $&"))));
