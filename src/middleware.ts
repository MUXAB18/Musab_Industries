import { NextResponse, type NextRequest } from "next/server";
import { businesses, businessFromHost, isSlug, type Slug } from "@/config/businesses";

// Clothing has its own designed pages; these extra ones come from the set shared by all three.
const SHARED_FOR_CLOTHING = /^\/(process|contact|quote|products\/.+)\/?$/;
// Addresses the clothing pages had before the group front page existed.
const OLD_CLOTHING = /^\/(products|fabrics|about|blog|process|contact|quote)(\/|$)/;

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const rewrite = (path: string) => { const url = req.nextUrl.clone(); url.pathname = path; return NextResponse.rewrite(url); };
  const section = (slug: Slug, rest: string) =>
    slug !== "clothing" || SHARED_FOR_CLOTHING.test(rest) ? `/sites/${slug}${rest}` : `/clothing${rest}`;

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
export const config = { matcher: ["/((?!api|admin|unsubscribe|_next|.*\\.[\\w]+$).*)"] };
