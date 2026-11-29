import { getGlobal, getRobots } from "./store";

/** Always blocked, whatever is added in the panel. */
export const BUILT_IN = ["/admin", "/automation", "/seopanel", "/api", "/unsubscribe"];

export async function robotsRules() {
  const [g, r] = await Promise.all([getGlobal(), getRobots()]);
  if (g.hideSite) return { hidden: true, rules: [{ userAgent: "*", disallow: ["/"] }] };
  const split = (s: string) => s.split("\n").filter(Boolean);
  return {
    hidden: false,
    rules: [
      // Pictures added in the panels stay readable although the rest of /api is closed.
      { userAgent: "*", allow: ["/", "/api/media/", "/api/seo-media/", ...r.allow], disallow: [...BUILT_IN, ...r.disallow] },
      // A crawler with its own group ignores the general one, so the private areas are repeated.
      ...r.bots.map((b) => ({ userAgent: b.agent, ...(b.allow ? { allow: split(b.allow) } : {}), disallow: [...new Set([...BUILT_IN, ...split(b.disallow)])] })),
    ],
  };
}
