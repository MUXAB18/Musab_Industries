import { STATUS_LABELS, type Status } from "@/lib/leads";
import { ORDER_LABELS, type OrderStatus } from "@/lib/order-status";

export const fmt = (d: Date | string | null | undefined, time = true) =>
  d ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(d)) : "-";

export function Flash({ q }: { q: { msg?: string; error?: string } }) {
  if (q.error) return <p className="a-flash bad" role="alert">{q.error}</p>;
  return q.msg ? <p className="a-flash" role="status">{q.msg}</p> : null;
}
export const Badge = ({ status }: { status: string }) => <span className={`a-badge s-${status}`}>{STATUS_LABELS[status as Status] ?? ORDER_LABELS[status as OrderStatus] ?? status.replace(/_/g, " ")}</span>;
export const Title = ({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) => <div className="a-title"><h1>{children}</h1>{actions}</div>;
export function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="a-muted">Nothing to show yet.</p>;
  return <ul className="a-bars">{rows.map((r) => <li key={r.label}><span>{r.label}</span><i><b style={{ width: `${(r.n / max) * 100}%` }} /></i><em>{r.n}</em></li>)}</ul>;
}
/** Ranking line: position 1 is drawn at the top. */
export function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <span className="a-muted">-</span>;
  const min = Math.min(...points), range = Math.max(...points) - min || 1;
  const d = points.map((p, i) => `${(i / (points.length - 1)) * 116 + 2},${((p - min) / range) * 24 + 3}`).join(" ");
  return <svg width="120" height="30" viewBox="0 0 120 30" role="img" aria-label={`Position went from ${points[0]} to ${points[points.length - 1]}`}><polyline points={d} fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
}
