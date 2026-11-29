// Pieces of the two dashboards.
import Link from "next/link";
import Icon, { type IconName } from "./icons";

export function CardHead({ title, note, href, label, children }: { title: string; note?: string; href?: string; label?: string; children?: React.ReactNode }) {
  return (
    <header className="d-head">
      <div><h2>{title}</h2>{note && <p className="a-muted">{note}</p>}</div>
      {children}
      {href && <Link href={href} className="a-icon ring" aria-label={label ?? `Open ${title}`} title={label ?? `Open ${title}`}><Icon name="open" size={18} /></Link>}
    </header>
  );
}

export const Switch = ({ label, items }: { label: string; items: { href: string; text: string; on: boolean }[] }) =>
  <nav className="d-switch" aria-label={label}>{items.map((i) => <Link key={i.href} href={i.href} scroll={false} aria-current={i.on ? "page" : undefined}>{i.text}</Link>)}</nav>;

/** Rounded columns over dashed guides. The tallest column is drawn darkest. */
export function BarChart({ bars, empty, max }: { bars: { label: string; n: number }[]; empty: string; max?: number }) {
  const most = Math.max(0, ...bars.map((b) => b.n));
  const top = max ?? Math.max(4, Math.ceil(most / 4) * 4);
  return (
    <div className="d-chart">
      <div className="d-guides" aria-hidden="true">{[4, 3, 2, 1, 0].map((i) => <i key={i}><span>{(top / 4) * i}</span></i>)}</div>
      <ol>
        {bars.map((b) => (
          <li key={b.label}>
            <span className="d-col"><b className={b.n && b.n === most ? "most" : b.n ? "" : "none"} style={{ height: `${(b.n / top) * 100}%` }}><em>{b.n}</em></b></span>
            <small>{b.label}</small>
          </li>
        ))}
      </ol>
      {most === 0 && <p className="d-empty">{empty}</p>}
    </div>
  );
}

export const Shortcuts = ({ items }: { items: { href: string; label: string; icon: IconName }[] }) =>
  <ul className="d-short">{items.map((i) => <li key={i.href}><Link href={i.href}><span><Icon name={i.icon} /></span>{i.label}</Link></li>)}</ul>;

export type Notice = { text: string; bad?: boolean; href?: string };
/** Warnings folded into one line, so they are seen without pushing the dashboard off the screen. */
export function Notices({ items }: { items: Notice[] }) {
  if (!items.length) return null;
  const line = (n: Notice) => <>{n.text} {n.href && <Link href={n.href}>Open</Link>}</>;
  const tone = items.some((n) => n.bad) ? "a-flash bad" : "a-flash";
  if (items.length === 1) return <p className={`${tone} d-notice`} id="notices"><Icon name="alert" size={18} /><span>{line(items[0])}</span></p>;
  return (
    <details className={`${tone} d-notices`} id="notices">
      <summary><Icon name="alert" size={18} /><span>{items[0].text}</span><em>Show all {items.length}</em></summary>
      <ul>{items.map((n) => <li key={n.text}>{line(n)}</li>)}</ul>
    </details>
  );
}
