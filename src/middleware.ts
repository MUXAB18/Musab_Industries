import { NextResponse, type NextRequest } from "next/server";
import { businesses, businessFromHost, isSlug, mainUrl, type Slug } from "@/config/businesses";

// Clothing has its own designed pages; these extra ones come from the set shared by all three.
const SHARED_FOR_CLOTHING = /^\/(process|contact|quote|products\/.+)\/?$/;
// Addresses the clothing pages had before the group front page existed.
const OLD_CLOTHING = /^\/(products|fabrics|about|blog|process|contact|quote)(\/|$)/;

// Redirects set in the SEO panel. They are read through the site's own address and kept for 5 minutes,
// which keeps the number of database queries low. A failed read is tried again after 15 seconds,
// and the page is shown normally if they cannot be read.
let known: Record<string, [string, number]> = {}, nextRead = 0;
async function redirects(req: NextRequest) {
  if (Date.now() < nextRead) return known;
  nextRead = Date.now() + 15_000;
  // Only a local address is taken from the request: a made-up Host header must not choose where the list comes from.
  const local = ["localhost", "127.0.0.1"].includes(req.nextUrl.hostname);
  try {
    const res = await fetch(new URL("/api/redirects", local ? req.nextUrl.origin : mainUrl()), { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (res.ok) { known = await res.json(); nextRead = Date.now() + 5 * 60_000; }
  } catch { /* keep the last list */ }
  return known;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const rewrite = (path: string) => { const url = req.nextUrl.clone(); url.pathname = path; return NextResponse.rewrite(url); };
  const section = (slug: Slug, rest: string) =>
    slug !== "clothing" || SHARED_FOR_CLOTHING.test(rest) ? `/sites/${slug}${rest}` : `/clothing${rest}`;

  const bare = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (!/^\/(admin|automation|seopanel)(\/|$)/.test(bare)) {
    const hit = (await redirects(req))[bare];
    if (hit) {
      const target = new URL(hit[0], req.url);
      if (hit[0].startsWith("/") && !target.search) target.search = search;
      return NextResponse.redirect(target, hit[1] === 302 ? 302 : 301);
    }
  }

  // The SEO panel is the same on every domain and guards itself.
  if (pathname === "/seopanel" || pathname.startsWith("/seopanel/")) return NextResponse.next();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return NextResponse.next();
  // Old .html and .php addresses are matched only so that they can be redirected.
  if (/\.(html?|php|aspx)$/.test(pathname)) return NextResponse.next();

  // The social automation pages are the same on every domain. Signed-out visitors go straight to sign-in;
  // the pages themselves check that the session is genuine.
  if (pathname === "/automation" || pathname.startsWith("/automation/")) {
    if (req.cookies.has("mci_session")) return NextResponse.next();
    const url = req.nextUrl.clone(); url.pathname = "/admin/login"; url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  // The internal folder is not a public address.
  if (pathname === "/sites" || pathname.startsWith("/sites/")) return rewrite("/not-found");

  // A business with its own domain is served at the root of it.
  const own = businessFromHost(req.headers.get("host"));
  if (own) return rewrite(section(own, pathname === "/" ? "" : pathname));

  const first = pathname.split("/")[1];
  if (isSlug(first)) {
    const rest = pathname.slice(first.length + 1).replace(/\/$/, "");
    if (businesses[first].domain) return NextResponse.redirect(`https://${businesses[first].domain}${rest}${search}`, 308);
    const target = section(first, rest);
    return target === pathname ? NextResponse.next() : rewrite(target);
  }
  if (OLD_CLOTHING.test(pathname)) {
    const url = req.nextUrl.clone(); url.pathname = `/clothing${pathname}`;
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}
export const config = { matcher: ["/((?!api|admin|unsubscribe|_next|.*\\.[\\w]+$).*)", "/((?!api|_next).*\\.(?:html|htm|php|aspx))"] };
