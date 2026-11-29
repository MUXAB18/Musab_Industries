"use client";
import { useState } from "react";
import Link from "next/link";
import { LEATHER_COLOURS } from "../leather-options";
import In from "../kit/In";
import { Arrow } from "./parts";

export type Finish = { name: string; on: { name: string; href: string }[] };

// How each finish is shown and what it means. A finish added in the admin panel under another name gets the plain tag.
const KINDS: [RegExp, string, string][] = [
  [/patch/i, "patch", "A leather patch carrying your mark, stitched onto the piece."],
  [/blind|emboss/i, "blind", "Your mark pressed into the leather, with no ink or foil."],
  [/foil/i, "foil", "Your mark pressed into the leather with a metallic foil."],
  [/stamp/i, "stamp", "Your logo stamped into the leather inside a pressed frame."],
  [/paint/i, "paint", "Cut edges sealed and coloured with edge paint."],
  [/burnish/i, "burnish", "Cut edges rubbed smooth until they darken and shine."],
  [/buckle/i, "buckle", "A buckle made to your design or reference."],
  [/hardware|zip/i, "hardware", "Zips and metal parts to your specification."],
  [/label/i, "label", "A woven label with your name, sewn in."],
  [/lining/i, "lining", "A lining chosen for your range, finished with your brand."],
  [/box|pack/i, "box", "Each piece packed in a gift box for your range."],
];
const kindOf = (name: string) => KINDS.find(([re]) => re.test(name)) ?? [null, "tag", "Tell us how you want this finish and we confirm it on the sample."] as const;
const BLACK = "#1c1c20";

function Mark() {
  return <span className="ls-mark"><i /></span>;
}

function Effect({ kind, name }: { kind: string; name: string }) {
  if (kind === "blind" || kind === "foil") return <div className="ls-die"><Mark /></div>;
  if (kind === "stamp") return <div className="ls-die ls-frame"><Mark /></div>;
  if (kind === "patch") return <div className="ls-die ls-patch"><Mark /></div>;
  if (kind === "paint" || kind === "burnish")
    return <svg className="ls-edge" viewBox="0 0 400 300" preserveAspectRatio="none">{[9, 14].map((n) => <rect key={n} x={n} y={n} width={400 - n * 2} height={300 - n * 2} rx={22 - n / 2} pathLength={1} />)}</svg>;
  if (kind === "buckle")
    return (
      <div className="ls-strap">
        <svg viewBox="0 0 150 130" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="14" y="14" width="104" height="102" rx="22" stroke="url(#ls-steel)" strokeWidth="15" /><path d="M24 65h112" stroke="#d6d6db" strokeWidth="9" /><defs><linearGradient id="ls-steel" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stopColor="#fafafa" /><stop offset=".45" stopColor="#8d8d94" /><stop offset=".7" stopColor="#e4e4e8" /><stop offset="1" stopColor="#5c5c63" /></linearGradient></defs></svg>
        <b /><b /><b />
      </div>
    );
  if (kind === "hardware") return <div className="ls-zip"><span className="ls-zip-open" /><span className="ls-zip-teeth" /><span className="ls-zip-pull"><i /></span></div>;
  if (kind === "label") return <div className="ls-label"><Mark /><b>Your label</b></div>;
  if (kind === "lining") return <div className="ls-flap"><div className="ls-lining" /><div className="ls-fold" /></div>;
  if (kind === "box") return <div className="ls-box"><div className="ls-box-base" /><div className="ls-box-lid"><Mark /></div></div>;
  return <div className="ls-die ls-tag"><b>{name}</b></div>;
}

/** The finishing bench: a hide under a lamp. The lamp follows the pointer, and each finish is pressed onto it. */
export default function Bench({ finishes, quoteHref }: { finishes: Finish[]; quoteHref: string }) {
  const [at, setAt] = useState(0);
  const [tone, setTone] = useState(0);
  const finish = finishes[Math.min(at, finishes.length - 1)];
  const [, kind, note] = kindOf(finish.name);
  const shade = LEATHER_COLOURS[tone];

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--lx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty("--ly", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    e.currentTarget.classList.add("is-lit");
  };
  const rest = (e: React.PointerEvent<HTMLDivElement>) => { e.currentTarget.style.removeProperty("--lx"); e.currentTarget.style.removeProperty("--ly"); e.currentTarget.classList.remove("is-lit"); };
  const keys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (at + step + finishes.length) % finishes.length;
    setAt(next);
    e.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  return (
    <In className="ls-bench">
      <div className="ls-bench-view">
        <div className={`ls-hide ls-fx-${kind}`} style={{ "--tone": shade.hex ?? BLACK } as React.CSSProperties} onPointerMove={move} onPointerDown={move} onPointerLeave={rest}
          role="img" aria-label={`Illustration of ${finish.name.toLowerCase()} on ${shade.name.toLowerCase()} leather`}>
          <span className="ls-grain" />
          <span className="ls-seam-box" />
          <div className="ls-fx" key={finish.name} aria-hidden="true"><Effect kind={kind} name={finish.name} /></div>
          <span className="ls-lamp" />
        </div>
        <div className="ls-bench-foot">
          <div className="ls-tones" role="radiogroup" aria-label="Leather colour">
            {LEATHER_COLOURS.map((c, i) => <button key={c.name} type="button" role="radio" aria-checked={tone === i} onClick={() => setTone(i)}><i style={{ background: c.swatch }} />{c.name}</button>)}
          </div>
          <p>Screen illustration with our mark. Your sample is made with yours.</p>
        </div>
      </div>

      <div className="ls-bench-side">
        <div className="ls-finlist" role="radiogroup" aria-label="Choose a finish" onKeyDown={keys}>
          {finishes.map((f, i) => (
            <button key={f.name} type="button" role="radio" aria-checked={at === i} tabIndex={at === i ? 0 : -1} style={{ "--i": i } as React.CSSProperties} onClick={() => setAt(i)}>{f.name}</button>
          ))}
        </div>
        <div className="ls-finpanel" key={finish.name} aria-live="polite">
          <h3>{finish.name}</h3>
          <p>{note}</p>
          {finish.on.length > 0 && <p className="ls-finon">Offered on {finish.on.map((p, i) => <span key={p.href}>{i > 0 && ", "}<Link href={p.href}>{p.name}</Link></span>)}</p>}
          <a className="ls-pill" href={quoteHref}>Ask for this finish <Arrow /></a>
        </div>
      </div>
    </In>
  );
}
