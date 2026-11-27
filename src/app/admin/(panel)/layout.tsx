import { requireUser } from "@/lib/auth";
import { logout } from "../actions/auth";
import Nav from "@/components/admin/Nav";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="a-shell">
      <aside className="a-side">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-musab-light.png" alt="Musab Industries" width={95} height={55} />
        <Nav owner={user.role === "owner"} />
        <form action={logout}><p>{user.email}</p><button className="a-btn ghost">Sign out</button></form>
      </aside>
      <main id="main" className="a-main">{children}</main>
    </div>
  );
}
