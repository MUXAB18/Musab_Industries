import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

/** All, then the three categories. The same switch on every list in the panel. */
export default function CategoryTabs({ path, current, extra = {}, counts }: {
  path: string; current: string | null; extra?: Record<string, string | undefined>; counts?: Record<string, number>;
}) {
  const href = (business?: string) => {
    const q = new URLSearchParams(Object.entries({ ...extra, business }).filter((e): e is [string, string] => !!e[1])).toString();
    return q ? `${path}?${q}` : path;
  };
  const total = counts && Object.values(counts).reduce((a, b) => a + b, 0);
  const tab = (slug: string | undefined, name: string, n: number | undefined) => (
    <Link key={name} href={href(slug)} aria-current={(slug ?? null) === current ? "page" : undefined}>{name}{n !== undefined && <b>{n}</b>}</Link>
  );
  return (
    <nav className="a-cats" aria-label="Category">
      {tab(undefined, "All categories", total)}
      {CATEGORIES.map((c) => tab(c.slug, c.name, counts ? counts[c.slug] ?? 0 : undefined))}
    </nav>
  );
}
