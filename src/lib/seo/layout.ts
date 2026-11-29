// The header and footer of the three categories: what ships with the code, and how saved changes are cleaned.
import { to, hubHref, GROUP_NAME, GROUP_TAGLINE, businesses, type Slug } from "@/config/businesses";
import { lines } from "@/config/site";
import { block, line, list, rec, safeUrl, webUrl } from "./types";

export type NavLink = { label: string; href: string };
export type MenuLink = NavLink & { note: string };
export type HeaderLayout = { logo: string; bar: NavLink[]; menu: MenuLink[]; button: NavLink };
export type FooterLayout = {
  logo: string; tagline: string; address: string; map: string; phone: string; email: string;
  columns: { title: string; links: NavLink[] }[]; highlights: string; copyright: string; legal: NavLink[]; payments: string;
};
export type SiteLayouts = Partial<Record<Slug, { header?: HeaderLayout; footer?: FooterLayout }>>;

export function defaultHeader(slug: Slug): HeaderLayout {
  const c = (path: string) => to(slug, path);
  const l = (href: string, label: string): NavLink => ({ href, label });
  const m = (href: string, label: string, note: string): MenuLink => ({ href, label, note });
  const all = m(hubHref(slug), "All Musab businesses", "Clothing, leather goods and surgical instruments");
  const end = [m(c("/about"), "About", "Who we are and how we work"), m(c("/blog"), "Blog", slug === "clothing" ? "Guides on tech packs, fabrics and finishes" : "Buyer guides")];
  const contact = m(c("/contact"), "Contact", "Email us or send a quote request");
  if (slug === "leather") return {
    logo: "/logo-musab-mono.png", button: l(c("/quote"), "Request a quote"),
    bar: [l("#top", "Home"), l(c("/products"), "Products"), l(c("/about"), "About"), l(c("/contact"), "Contact")],
    menu: [m(c("/#top"), "Home", "Back to the start"), m(c("/products"), "Products", "Every jacket, wallet and belt we make"),
      m(c("/products/category/jackets"), "Jackets", "Biker, bomber and classic leather jackets"), m(c("/products/category/wallets"), "Wallets", "Bifold wallets, card holders and long wallets"),
      m(c("/products/category/belts"), "Belts", "Dress, casual and reversible belts"), m(c("/process"), "Process", "From your brief to shipped cartons"), ...end, contact, all],
  };
  if (slug === "surgical") return {
    logo: "/logo-musab-ocean.png", button: l(c("/quote"), "Request a quote"),
    bar: [l("#top", "Home"), l(c("/products"), "Products"), l(c("/process"), "Process"), l(c("/about"), "About"), l(c("/contact"), "Contact")],
    menu: [m(c("/#top"), "Home", "Back to the start"), m(c("/products"), "Products", "Scissors, forceps, holders and retractors"),
      m(c("/products/category/scissors"), "Scissors", "Operating, dissecting and bandage scissors"), m(c("/products/category/forceps"), "Forceps and tweezers", "Dressing, tissue, haemostatic forceps and tweezers"),
      m(c("/products/category/holders"), "Holders and retractors", "Needle holders, scalpel handles and retractors"), m(c("/process"), "Process", "From your specification to shipped lots"), ...end, contact, all],
  };
  return {
    logo: "/logo-musab-light.png", button: l(c("/#quote"), "Request a quote"),
    bar: [l("#top", "Home"), l(c("/products"), "Products"), l(c("/fabrics"), "Fabrics"), l("#process", "Process")],
    menu: [m(c("/#top"), "Home", "Back to the start"), m(c("/products"), "Products", "Every garment we make, with colours and options"),
      m(c("/#lines"), "Product lines", "Streetwear, uniforms and sportswear"), m(c("/fabrics"), "Fabrics", "Compare weight, feel and decoration options"),
      m(c("/process"), "Process", "From tech pack to shipped cartons"), ...end, m(c("/#terms"), "Order terms", "Minimums and lead times"), contact, all],
  };
}

export function defaultFooter(slug: Slug): FooterLayout {
  const c = (path: string) => to(slug, path), l = (path: string, label: string): NavLink => ({ href: c(path), label });
  const base = { address: "", map: "", phone: "", email: "", highlights: "", legal: [] as NavLink[], payments: "" };
  const all = { href: hubHref(slug), label: "All Musab businesses" };
  if (slug === "clothing") return {
    ...base, logo: "/logo-musab-dark.png", tagline: "Custom clothing manufacturing for brands, teams and businesses.", copyright: "© {year} Musab Industries · All rights reserved",
    columns: [
      { title: "Company", links: [l("/products", "All products"), l("/#lines", "Product lines"), l("/fabrics", "Fabrics"), l("/process", "Production process"), l("/#terms", "Order terms"), l("/about", "About us"), l("/blog", "Guides"), l("/contact", "Contact"), all] },
      { title: "Product lines", links: lines.map((x) => l("/#lines", x.title)) },
    ],
  };
  return {
    ...base, logo: "", tagline: GROUP_TAGLINE, copyright: `© {year} ${GROUP_NAME}`,
    columns: [
      { title: "Products", links: businesses[slug].categories.map((x) => l(`/products/category/${x.id}`, x.label)) },
      { title: "Company", links: [l("/process", "Process"), l("/about", "About"), l("/blog", "Blog"), l("/contact", "Contact"), all] },
    ],
  };
}

const nav = (v: unknown): NavLink | null => { const x = rec(v), label = line(x.label, 80), href = safeUrl(x.href); return label && href ? { label, href } : null; };
const menu = (v: unknown): MenuLink | null => { const n = nav(v); return n ? { ...n, note: line(rec(v).note, 160) } : null; };
export function cleanHeader(v: unknown, fallback: HeaderLayout): HeaderLayout {
  const h = rec(v);
  return { logo: webUrl(h.logo) || fallback.logo, bar: list(h.bar, nav, 7), menu: list(h.menu, menu, 16), button: nav(h.button) ?? fallback.button };
}
export function cleanFooter(v: unknown, fallback: FooterLayout): FooterLayout {
  const f = rec(v);
  return {
    logo: webUrl(f.logo) || fallback.logo, tagline: line(f.tagline, 300), address: block(f.address, 400), map: webUrl(f.map), phone: line(f.phone, 60), email: line(f.email, 160),
    columns: list(f.columns, (x) => { const col = rec(x), title = line(col.title, 80), links = list(col.links, nav, 20); return title && links.length ? { title, links } : null; }, 4),
    highlights: block(f.highlights, 600), copyright: line(f.copyright, 200), legal: list(f.legal, nav, 10), payments: line(f.payments, 300),
  };
}
