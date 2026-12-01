import "../admin/admin.css";
import "./automation.css";
import { sql } from "drizzle-orm";
import { db, socialPosts } from "@/db";
import Shell from "@/components/admin/Shell";
import { manrope } from "@/components/admin/font";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Automation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
// "Publish now" can wait on the platforms.
export const maxDuration = 60;

export default async function Automation({ children }: { children: React.ReactNode }) {
  const user = await requireUser(undefined, "/automation");
  const [waiting] = await db.select({ n: sql<number>`count(*) filter (where status in ('failed','ready_to_copy'))::int` }).from(socialPosts);
  return (
    <div className={`admin-root au-root ${manrope.variable}`}>
      <Shell user={user} area="automation"
        alert={{ href: "/automation/queue#attention", count: waiting.n, label: waiting.n === 1 ? "1 post needs you" : `${waiting.n} posts need you` }}
        top={[
          { href: "/automation", label: "Overview", exact: true },
          { href: "/automation/posts", label: "Posts", also: ["/automation/import", "/automation/compose"] }, { href: "/automation/queue", label: "Queue" },
          { href: "/automation/calendar", label: "Calendar" }, { href: "/automation/results", label: "Results" }, { href: "/automation/content", label: "Content" },
          { href: "/automation/replies", label: "Emails" }, { href: "/automation/accounts", label: "Accounts" },
          { href: "/automation/settings", label: "Settings" },
        ]}
        rail={[
          { href: "/automation", label: "Overview", icon: "home", exact: true }, { href: "/automation/recurring", label: "Repeating posts", icon: "repeat" },
          { href: "/automation/media", label: "Pictures", icon: "image" }, { href: "/automation/compose", label: "New post", icon: "pencil" },
          { href: "/admin", label: "Admin panel", icon: "grid", exact: true },
        ]}>
        {children}
      </Shell>
    </div>
  );
}
