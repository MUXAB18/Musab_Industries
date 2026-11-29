import Link from "next/link";
import { logout } from "@/app/admin/actions/auth";
import Icon from "./icons";
import { RailNav, TopNav, type NavItem, type RailItem } from "./Nav";

export const personName = (email: string) => {
  const first = email.split("@")[0].split(/[._+\-\d]/).find(Boolean) ?? "there";
  return first[0].toUpperCase() + first.slice(1);
};

/** The frame shared by the admin panel and social automation: a top bar, a side rail and the page. */
export default function Shell({ user, area, top, rail, alert, search, children }: {
  user: { email: string; role: string }; area: string; top: NavItem[]; rail: RailItem[];
  alert: { href: string; count: number; label: string }; search?: boolean; children: React.ReactNode;
}) {
  const owner = user.role === "owner";
  const settings: RailItem = area === "automation"
    ? { href: "/automation/settings", label: "Automation settings", icon: "settings" }
    : { href: "/admin/settings", label: "Settings", icon: "settings" };
  const showSettings = area === "automation" || owner;
  return (
    <div className="a-shell">
      <header className="a-top">
        <Link href={area === "automation" ? "/automation" : "/admin"} className="a-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-musab-dark.png" alt="Musab Industries" width={83} height={48} />
        </Link>
        <TopNav items={top} label={area === "automation" ? "Automation sections" : "Admin sections"} />
        <div className="a-tools">
          {search && (
            <>
              <button type="button" className="a-icon ring" popoverTarget="a-search" aria-label="Search leads"><Icon name="search" /></button>
              <form id="a-search" popover="auto" className="a-menu" action="/admin/leads">
                <label>Search leads<input name="q" type="search" placeholder="Company, name or email" required autoFocus /></label>
                <button className="a-btn">Search</button>
              </form>
            </>
          )}
          <Link href={alert.href} className="a-icon ring" aria-label={alert.label} title={alert.label}><Icon name="bell" />{alert.count > 0 && <b className="a-dot" />}</Link>
          <button type="button" className="a-me" popoverTarget="a-account" aria-label="Your account"><span className="a-avatar">{personName(user.email)[0]}</span><Icon name="down" size={16} /></button>
          <div id="a-account" popover="auto" className="a-menu">
            <p><b>{user.email}</b><span className="a-muted">{owner ? "Owner" : "Staff"}</span></p>
            {showSettings && <Link href={settings.href}>Settings</Link>}
            <Link href={area === "automation" ? "/admin" : "/automation"}>{area === "automation" ? "Admin panel" : "Automation panel"}</Link>
            <form action={logout}><button className="a-btn ghost">Sign out</button></form>
          </div>
        </div>
      </header>
      <aside className="a-rail">
        <RailNav items={rail} label="Shortcuts" />
        <div>
          {showSettings && <RailNav items={[settings]} label="Settings" />}
          <form action={logout}><button className="a-icon" aria-label="Sign out" data-tip="Sign out"><Icon name="logout" /></button></form>
        </div>
      </aside>
      <main id="main" className="a-main">{children}</main>
    </div>
  );
}
