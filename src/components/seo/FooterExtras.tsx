import type { FooterLayout } from "@/lib/seo/layout";

/** Footer parts that are empty until someone fills them in under Site Layout. */
export default function FooterExtras({ f }: { f: FooterLayout }) {
  const highlights = f.highlights.split("\n").map((x) => x.trim()).filter(Boolean), payments = f.payments.split(",").map((x) => x.trim()).filter(Boolean);
  if (!(f.address || f.map || f.phone || highlights.length || f.legal.length || payments.length)) return null;
  return (
    <div className="seo-foot">
      {(f.address || f.map || f.phone) && <p>{f.address}{f.phone && <> {f.address && "·"} <a href={`tel:${f.phone.replace(/[^+\d]/g, "")}`}>{f.phone}</a></>}{f.map && <> · <a href={f.map} target="_blank" rel="noopener">Map</a></>}</p>}
      {highlights.length > 0 && <ul>{highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
      {payments.length > 0 && <ul className="pay" aria-label="Payment methods">{payments.map((p) => <li key={p}>{p}</li>)}</ul>}
      {f.legal.length > 0 && <p>{f.legal.map((l, i) => <a key={i} href={l.href}>{l.label}</a>)}</p>}
    </div>
  );
}
