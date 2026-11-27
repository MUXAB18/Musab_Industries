"use client";
import { to } from "@/config/businesses";
import Link from "next/link";
import { useState } from "react";

type P = { slug: string; topic: string; title: string; excerpt: string; minutes: number };

function Cover({ slug }: { slug: string }) {
  if (slug === "prepare-a-tech-pack")
    return (
      <svg viewBox="0 0 400 260" aria-hidden="true" className="cv">
        <g className="cv-draw"><path d="M120 60 L160 40 Q200 70 240 40 L280 60 L310 100 L270 120 L270 220 L130 220 L130 120 L90 100 Z" /></g>
        <g className="cv-dim"><path d="M130 236 H270 M130 230 V242 M270 230 V242" /><path d="M326 40 V220 M320 40 H332 M320 220 H332" /></g>
        <circle className="cv-dot" cx="200" cy="105" r="5" />
      </svg>
    );
  if (slug === "choosing-fabric-weight")
    return (
      <svg viewBox="0 0 400 260" aria-hidden="true" className="cv">
        {[0, 1, 2, 3].map((i) => <rect key={i} className="cv-layer" style={{ "--i": i } as React.CSSProperties} x={70 + i * 12} y={50 + i * 20} width="250" height="130" rx="6" />)}
        <path className="cv-dim" d="M345 70 V210 M339 70 H351 M339 210 H351" />
      </svg>
    );
  return (
    <svg viewBox="0 0 400 260" aria-hidden="true" className="cv">
      <circle className="cv-draw" cx="200" cy="130" r="70" />
      <path className="cv-stitch" d="M120 130 H280" /><path className="cv-stitch" d="M200 50 V210" />
      <path className="cv-stitch" d="M144 74 L256 186" /><path className="cv-stitch" d="M256 74 L144 186" />
    </svg>
  );
}

export default function BlogIndex({ posts }: { posts: P[] }) {
  const topics = ["All", ...Array.from(new Set(posts.map((p) => p.topic)))];
  const [t, setT] = useState("All");
  const shown = posts.filter((p) => t === "All" || p.topic === t);
  return (
    <>
      <div className="bf" role="radiogroup" aria-label="Filter guides by topic">
        {topics.map((x) => <button key={x} type="button" role="radio" aria-checked={t === x} className={t === x ? "on" : ""} onClick={() => setT(x)}>{x}</button>)}
      </div>
      <ul className="bgrid" key={t}>
        {shown.map((p, i) => (
          <li key={p.slug} className={i === 0 && t === "All" ? "feat" : ""} style={{ "--i": i } as React.CSSProperties}>
            <Link href={to("clothing", `/blog/${p.slug}`)} className="bcard">
              <span className="bcover"><Cover slug={p.slug} /><em>{p.topic}</em></span>
              <span className="btext">
                <small>{p.minutes} min read</small>
                <b>{p.title}</b>
                <span>{p.excerpt}</span>
                <i className="bmore">Read the guide <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></i>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
