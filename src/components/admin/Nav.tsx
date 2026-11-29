"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import Icon, { type IconName } from "./icons";

/** `exact` marks the item only on that address; `also` lists other sections that belong to it. */
export type NavItem = { href: string; label: string; exact?: boolean; also?: string[] };
export type RailItem = NavItem & { icon: IconName };

const isOn = (path: string, { href, exact, also }: NavItem) =>
  exact ? path === href : [href, ...(also ?? [])].some((h) => path === h || path.startsWith(`${h}/`));

export function TopNav({ items, label }: { items: NavItem[]; label: string }) {
  const path = usePathname();
  // Menus stay open across page changes unless they are closed here.
  // On a phone the bar scrolls sideways, so the current section is brought into view.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[popover]:popover-open").forEach((m) => m.hidePopover());
    document.querySelector('.a-nav [aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [path]);
  return (
    <nav className="a-nav" aria-label={label}>
      {items.map((i) => <Link key={i.href} href={i.href} aria-current={isOn(path, i) ? "page" : undefined}>{i.label}</Link>)}
    </nav>
  );
}

export function RailNav({ items, label }: { items: RailItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label}>
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="a-icon" aria-label={i.label} data-tip={i.label} aria-current={isOn(path, i) ? "page" : undefined}><Icon name={i.icon} /></Link>
      ))}
    </nav>
  );
}
