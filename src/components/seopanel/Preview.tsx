import { checks, score, tone, type Scored } from "@/lib/seo/types";

export function Count({ value, min, max }: { value: string; min: number; max: number }) {
  const n = value.length;
  return <span className={`sp-count ${n && (n < min || n > max) ? "bad" : ""}`}>{n} characters, aim for {min} to {max}</span>;
}
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function GooglePreview({ url, title, description }: { url: string; title: string; description: string }) {
  return <div className="sp-google" aria-label="How it may look on Google"><small>{url.replace(/^https?:\/\//, "").replace(/\//g, " › ")}</small><b>{cut(title || "No title", 60)}</b><p>{cut(description || "No description. Google will pick some text from the page.", 160)}</p></div>;
}
export function SocialPreview({ url, title, description, image }: { url: string; title: string; description: string; image: string }) {
  return (
    <div className="sp-social" aria-label="How it may look when shared">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <img src={image} alt="" /> : <span>No share picture</span>}
      <div><small>{url.replace(/^https?:\/\//, "").split("/")[0]}</small><b>{cut(title, 70)}</b><small>{cut(description, 120)}</small></div>
    </div>
  );
}
export function Checklist({ page }: { page: Scored }) {
  const n = score(page);
  return (
    <>
      <h2>SEO score <span className={`sp-score ${tone(n)}`}>{n}</span></h2>
      <ul className="sp-checks">{checks(page).map((c) => <li key={c.label} className={c.ok ? "" : c.level}><i aria-hidden="true" /><span><span className="sr">{c.ok ? "Passed: " : "To fix: "}</span>{c.label}</span></li>)}</ul>
    </>
  );
}
