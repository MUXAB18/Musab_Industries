"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const ITEMS = [["/admin", "Dashboard"], ["/admin/leads", "Leads"], ["/admin/pipeline", "Pipeline"], ["/admin/replies", "Reply manager"], ["/admin/content", "Content"], ["/admin/social", "Social"], ["/admin/seo", "SEO"], ["/admin/settings", "Settings"]];
export default function Nav({ owner }: { owner: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections">
      {ITEMS.filter(([h]) => owner || h !== "/admin/settings").map(([h, t]) => {
        const on = h === "/admin" ? path === h : path.startsWith(h);
        return <Link key={h} href={h} aria-current={on ? "page" : undefined}>{t}</Link>;
      })}
    </nav>
  );
}
