"use client";
import { useState } from "react";
import Link from "next/link";
import { to } from "@/config/businesses";
import LeatherPhoto from "./LeatherPhoto";
import { LEATHER_COLOURS, SHOWCASE } from "./leather-options";

const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

type Props = { moq: number; sampleDays: number; contact: React.ReactNode };

export default function LeatherShowcase({ moq, sampleDays, contact }: Props) {
  const [index, setIndex] = useState(0);
  const [colour, setColour] = useState(0);
  const item = SHOWCASE[index], shade = LEATHER_COLOURS[colour];
  const category = to("leather", `/products/category/${item.categoryId}`);

  return (
    <div className="lx-show">
      <div className="lx-tabs" role="radiogroup" aria-label="Choose a product">
        {SHOWCASE.map((s, i) => <button key={s.id} type="button" role="radio" aria-checked={index === i} onClick={() => setIndex(i)}>{s.plural}</button>)}
      </div>

      {/* Every word is stretched to the same box, so short and long names show equally well around the product. */}
      <svg className="lx-word" viewBox="0 0 300 86" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="lx-stone" patternUnits="userSpaceOnUse" width="300" height="86"><image href="/hero/stone.webp" width="300" height="86" preserveAspectRatio="none" /></pattern>
          <linearGradient id="lx-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="86"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".55" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        </defs>
        {["url(#lx-stone)", "url(#lx-fade)"].map((fill) => <text key={fill} x="0" y="86" fontSize="99" textLength="300" lengthAdjust="spacingAndGlyphs" fill={fill}>{item.word}</text>)}
      </svg>

      <div className="lx-intro">
        <h1 id="home-h"><span>Custom</span> <span>leather</span> <span>{item.plural.toLowerCase()}.</span><span className="sr-only"> Manufacturer in Sialkot, Pakistan.</span></h1>
        <p className="lx-text">{item.text}</p>
        <Link href={to("leather", "/quote")} className="lx-explore">Request a quote <Arrow /></Link>
      </div>

      <div className="lx-stage" role="img" aria-label={`${shade.name} leather ${item.label.toLowerCase()}`}>
        {SHOWCASE.map((s, i) => <LeatherPhoto key={s.id} {...s.image} color={i === index ? shade.hex : null} className={`lx-product lx-${s.id} ${i === index ? "on" : ""}`} />)}
      </div>

      <div className="lx-pick">
        <fieldset>
          <legend>Choose colour</legend>
          <div className="lx-swatches">
            {LEATHER_COLOURS.map((c, i) => (
              <label key={c.name} title={c.name}><input type="radio" name="lx-colour" checked={colour === i} onChange={() => setColour(i)} /><span style={{ background: c.swatch }} /><b>{c.name}</b></label>
            ))}
          </div>
        </fieldset>
        <dl className="lx-facts">
          <div><dt>{moq}</dt><dd>pieces minimum per style</dd></div>
          <div><dt>{sampleDays} days</dt><dd>to your first sample</dd></div>
        </dl>
      </div>

      {contact}
      <Link href={category} className="lx-cta">See all {item.plural.toLowerCase()} <Arrow /></Link>
    </div>
  );
}
