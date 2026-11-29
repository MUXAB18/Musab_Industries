import { eq, sql } from "drizzle-orm";
import { db, leads } from "@/db";
import { requireUser } from "@/lib/auth";
import Shell from "@/components/admin/Shell";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [fresh] = await db.select({ n: sql<number>`count(*)::int` }).from(leads).where(eq(leads.status, "new"));
  return (
    <Shell user={user} area="admin" search
      alert={{ href: "/admin/leads?status=new", count: fresh.n, label: fresh.n === 1 ? "1 new lead" : `${fresh.n} new leads` }}
      top={[
        { href: "/admin", label: "Dashboard", exact: true }, { href: "/admin/leads", label: "Leads", also: ["/admin/pipeline"] }, { href: "/admin/orders", label: "Orders" },
        { href: "/admin/products", label: "Products" }, { href: "/admin/customers", label: "Customers" },
      ]}
      rail={[
        { href: "/admin", label: "Dashboard", icon: "home", exact: true }, { href: "/admin/leads/new", label: "Add lead", icon: "addperson", exact: true },
        { href: "/admin/orders/new", label: "New order", icon: "box", exact: true }, { href: "/admin/leads?hot=1", label: "Hot leads", icon: "flame", exact: true },
        { href: "/", label: "View the website", icon: "globe", exact: true },
      ]}>
      {children}
    </Shell>
  );
}
