"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { to } from "@/config/businesses";
import { INSTRUMENTS } from "./surgical-options";

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

type Props = { moq: number; sampleDays: number; contact: React.ReactNode };

export default function SurgicalShowcase({ moq, sampleDays, contact }: Props) {
  const [index, setIndex] = useState(0);
  const item = INSTRUMENTS[index];
  const category = to("surgical", `/products/category/${item.categoryId}`);

  return (
    <div className="sx-show">
      {/* the big faint word: once for the sky side, once for the ocean side */}
      {["sx-ghost", "sx-ghost over"].map((cls) => (
        <svg key={cls} className={cls} viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
          <text x="0" y="86" fontSize="118" textLength="300" lengthAdjust="spacingAndGlyphs">{item.word}</text>
        </svg>
      ))}

      <div className="sx-intro">
        <h1 id="home-h"><span>{item.title[0]}</span> <span>{item.title[1]}</span><span className="sr-only"> made in Sialkot, Pakistan.</span></h1>
        <p className="sx-text">{item.text}</p>
        <Link href={to("surgical", "/quote")} className="sx-quote">Request a quote <Arrow /></Link>
        <dl className="sx-facts">
          <div><dt>{moq}</dt><dd>pieces minimum per style</dd></div>
          <div><dt>{sampleDays} days</dt><dd>to your first sample</dd></div>
        </dl>
      </div>

      <div className="sx-stage">
        {INSTRUMENTS.map((s, i) => <img key={s.id} {...s.image} className={`sx-product sx-${s.id} ${i === index ? "on" : ""}`} alt={i === index ? s.alt : ""} aria-hidden={i !== index} fetchPriority={i === 0 ? "high" : "low"} />)}
      </div>

      <div className="sx-pick" role="radiogroup" aria-label="Choose an instrument group">
        {INSTRUMENTS.map((s, i) => (
          <button key={s.id} type="button" role="radio" aria-checked={index === i} onClick={() => setIndex(i)}>
            <span><img src={s.image.src} alt="" /></span>{s.label}
          </button>
        ))}
      </div>

      {contact}
      <Link href={category} className="sx-all"><i><Arrow /></i><span>See all <b>{item.label}</b></span></Link>
    </div>
  );
}
